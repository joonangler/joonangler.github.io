// CI의 e2e 실행 결과(Playwright JSON 보고서)를 한 줄 요약으로 낸다 — 통과 · 실패 · 건너뜀 · 재시도 끝에 통과(flaky) 수.
// 재시도(CI 설정은 2회) 끝에 통과한 시험이 로그 속에 묻히지 않도록, 그 시험 이름을 경고 주석(::warning::)과 실행 요약 페이지에 남긴다.
// 사용: node scripts/e2e-summary.mjs <report.json> [제목]
// 이 스크립트는 판정하지 않는다 — 실패는 playwright 단계의 종료 코드가 이미 잡는다. 보고서를 못 읽어도 0으로 끝내고 그 사실을 적는다.
import fs from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'

/** 보고서의 모든 시험(test)을 평평하게 모은다. */
export function collectTests(report) {
  const tests = []
  const walk = (suite, titles) => {
    const here = suite.title && !suite.title.endsWith('.ts') ? [...titles, suite.title] : titles
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        tests.push({ file: spec.file ?? suite.file ?? '', title: [...here, spec.title].join(' › '), project: test.projectName ?? '', status: test.status })
      }
    }
    for (const child of suite.suites ?? []) walk(child, here)
  }
  for (const suite of report.suites ?? []) walk(suite, [])
  return tests
}

/** 요약 값과 문장을 만든다. stats는 보고서의 값을 그대로 쓰고, flaky 이름은 시험 목록에서 모은다. */
export function summarize(report, title = 'e2e') {
  const stats = report?.stats
  if (!stats) return { ok: false, line: `${title}: 보고서를 읽지 못했다`, flaky: [] }
  const flaky = collectTests(report).filter((t) => t.status === 'flaky')
  const seconds = Math.round((stats.duration ?? 0) / 1000)
  const line = `${title}: 통과 ${stats.expected} · 실패 ${stats.unexpected} · 건너뜀 ${stats.skipped} · 재시도 끝에 통과 ${stats.flaky} (${seconds}초)`
  return { ok: true, line, flaky }
}

/**
 * 보고서 파일을 읽어 로그(log)와 실행 요약 파일(summaryFile)에 낸다 — 재시도 끝에 통과한 시험 하나마다 경고 주석 한 줄과 요약 항목 하나.
 * 판정하지 않는다: 실패는 playwright 단계의 종료 코드가 잡고, 여기서는 보고서를 못 읽어도 그 사실만 적는다. 시험이 이 출력을 직접 확인한다.
 */
export function run(file, title, { log = console.log, summaryFile = process.env.GITHUB_STEP_SUMMARY } = {}) {
  let report
  try {
    report = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    report = undefined
  }
  const { line, flaky } = summarize(report, title)
  log(line)
  const lines = [`### ${line}`]
  for (const t of flaky) {
    log(`::warning title=재시도 끝에 통과::${t.project} · ${t.file} · ${t.title}`)
    lines.push(`- 재시도 끝에 통과: \`${t.project}\` ${t.file} — ${t.title}`)
  }
  if (summaryFile) fs.appendFileSync(summaryFile, lines.join('\n') + '\n\n')
  return { line, flaky }
}

function main() {
  const [file, title] = process.argv.slice(2)
  run(file, title)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main()
