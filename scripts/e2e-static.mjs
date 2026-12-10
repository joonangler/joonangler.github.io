// 운영 빌드에서만 뜻이 있는 e2e를 한 명령으로 돌린다: 빌드 → 정적 서버 → 시험 → 서버 내림.
// 개발 서버는 검색 화면을 서버에서 다 그려서 대기 자리(스크립트 끔·번들 막힘)가 나오지 않는다.
// 대상은 e2e/*.spec.ts 중 E2E_STATIC을 적은 파일이다 — 새 시험이 그 이름을 쓰면 저절로 들어온다.
// 사용: npm run test:e2e:static [-- --skip-build] [playwright 인자…]
// 건너뜀이 하나라도 있으면 playwright가 0으로 끝나도 실패로 친다(시험이 조용히 빠지는 것을 막는다).
import { spawn, spawnSync } from 'child_process'
import fs from 'fs'
import http from 'http'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

/** 정적 내보내기를 GitHub Pages처럼 푼다 — 폴더는 index.html, 끝 슬래시 없는 폴더는 301, 없으면 404.html. */
export function resolveStatic(root, rawUrl) {
  const pathname = rawUrl.split(/[?#]/)[0]
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return { status: 400 }
  }
  const target = path.join(root, decoded)
  if (target !== root && !target.startsWith(root + path.sep)) return { status: 403 }
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    if (!pathname.endsWith('/')) return { status: 301, location: `${pathname}/` }
    const index = path.join(target, 'index.html')
    if (fs.existsSync(index)) return { status: 200, file: index }
  } else if (fs.existsSync(target)) {
    return { status: 200, file: target }
  }
  return { status: 404, file: path.join(root, '404.html') }
}

/** e2e 폴더에서 E2E_STATIC을 적은 시험 파일 이름(정렬). */
export function findStaticSpecs(dir) {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.spec.ts'))
    .filter((f) => fs.readFileSync(path.join(dir, f), 'utf8').includes('E2E_STATIC'))
    .sort()
}

/** playwright 종료 코드와 보고서 통계로 판정한다 — 건너뜀 0, 통과 1 이상, 실패 0이어야 한다. */
export function judgeRun(code, stats) {
  if (!stats) return { ok: false, message: '시험 보고서를 읽지 못했다' }
  const message = `통과 ${stats.expected} · 실패 ${stats.unexpected} · 건너뜀 ${stats.skipped}`
  const ok = code === 0 && stats.expected > 0 && stats.unexpected === 0 && stats.skipped === 0
  return { ok, message }
}

function serve(root, port) {
  const server = http.createServer((req, res) => {
    const r = resolveStatic(root, req.url ?? '/')
    if (r.status === 301) {
      res.writeHead(301, { location: r.location })
      return res.end()
    }
    if (!r.file || !fs.existsSync(r.file)) {
      res.writeHead(r.status)
      return res.end()
    }
    res.writeHead(r.status, { 'content-type': TYPES[path.extname(r.file)] ?? 'application/octet-stream' })
    fs.createReadStream(r.file).pipe(res)
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, () => resolve(server))
  })
}

async function main() {
  const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const args = process.argv.slice(2)
  const skipBuild = args.includes('--skip-build')
  const passthrough = args.filter((a) => a !== '--skip-build')
  const port = 3000 // playwright.config의 baseURL

  const specs = findStaticSpecs(path.join(repo, 'e2e'))
  if (specs.length === 0) {
    console.error('E2E_STATIC을 적은 시험 파일이 없다')
    return 1
  }

  if (!skipBuild) {
    // 글은 실제 content가 아니라 e2e fixtures를 읽는다 — 시험이 글 목록에 기대지 않게
    const build = spawnSync('npm', ['run', 'build:production'], {
      cwd: repo,
      stdio: 'inherit',
      env: {
        ...process.env,
        POSTS_DIR: path.join(repo, 'e2e/fixtures/posts'),
        DRAFTS_DIR: path.join(repo, 'e2e/fixtures/drafts'),
      },
    })
    if (build.status !== 0) return build.status ?? 1
  }

  let server
  try {
    server = await serve(path.join(repo, 'out'), port)
  } catch (e) {
    console.error(`${port}번 포트를 열지 못했다(${e.code ?? e.message}) — 이미 떠 있는 서버를 내리고 다시 돈다`)
    return 1
  }

  const report = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-static-')), 'report.json')
  try {
    const code = await new Promise((resolve) => {
      const child = spawn(
        'npx',
        ['playwright', 'test', ...specs.map((s) => `e2e/${s}`), '--project=chromium', '--reporter=list,json', ...passthrough],
        { cwd: repo, stdio: 'inherit', env: { ...process.env, E2E_STATIC: '1', PLAYWRIGHT_JSON_OUTPUT_NAME: report } }
      )
      child.on('exit', (c) => resolve(c ?? 1))
    })
    let stats
    try {
      stats = JSON.parse(fs.readFileSync(report, 'utf8')).stats
    } catch {
      stats = undefined
    }
    const verdict = judgeRun(code, stats)
    console.log(`\ne2e 운영 빌드: ${verdict.message} (${specs.join(', ')})`)
    return verdict.ok ? 0 : 1
  } finally {
    server.close()
    fs.rmSync(path.dirname(report), { recursive: true, force: true })
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  process.exit(await main())
}
