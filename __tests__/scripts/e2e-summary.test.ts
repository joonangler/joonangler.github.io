import { spawnSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { collectTests, run, summarize } from '../../scripts/e2e-summary.mjs'

// Playwright JSON 보고서의 꼴: 최상위 suite = 파일, 그 안에 describe suite, spec 안에 프로젝트별 test
const report = {
  stats: { expected: 3, unexpected: 1, flaky: 1, skipped: 2, duration: 90_400 },
  suites: [
    {
      title: 'nav.spec.ts',
      file: 'nav.spec.ts',
      specs: [{ title: 'opens', file: 'nav.spec.ts', tests: [{ projectName: 'chromium', status: 'expected' }] }],
      suites: [
        {
          title: 'fold',
          specs: [
            { title: 'flips late', file: 'nav.spec.ts', tests: [{ projectName: 'webkit', status: 'flaky' }] },
            { title: 'breaks', file: 'nav.spec.ts', tests: [{ projectName: 'webkit', status: 'unexpected' }] },
            { title: 'skipped here', file: 'nav.spec.ts', tests: [{ projectName: 'webkit', status: 'skipped' }] },
          ],
        },
      ],
    },
  ],
}

describe('collectTests', () => {
  it('flattens nested suites and keeps project, file and the describe path in the title', () => {
    const tests = collectTests(report)
    expect(tests).toHaveLength(4)
    expect(tests.find((t) => t.status === 'flaky')).toEqual({
      file: 'nav.spec.ts',
      title: 'fold › flips late',
      project: 'webkit',
      status: 'flaky',
    })
  })
})

describe('summarize', () => {
  it('reports pass, fail, skipped and retried-then-passed counts from the report stats', () => {
    const { line, flaky } = summarize(report, 'e2e (webkit)')
    expect(line).toBe('e2e (webkit): 통과 3 · 실패 1 · 건너뜀 2 · 재시도 끝에 통과 1 (90초)')
    expect(flaky.map((t) => t.title)).toEqual(['fold › flips late'])
  })

  it('says so when the report is missing instead of reporting zeros', () => {
    const { ok, line } = summarize(undefined, 'e2e (webkit)')
    expect(ok).toBe(false)
    expect(line).toContain('보고서를 읽지 못했다')
  })
})

// 출력 쪽(run · main) — 「재시도 끝에 통과한 시험이 묻히지 않는다」는 이 출력이 하는 일이라 파일 입출력까지 직접 본다.
// fixture: 재시도 통과가 서로 다른 프로젝트 · 중첩 describe에 둘, 그 곁에 실패 · 건너뜀 · 통과가 있어 경고가 flaky에만 붙는지 가른다.
const twoFlaky = {
  stats: { expected: 2, unexpected: 1, flaky: 2, skipped: 1, duration: 61_000 },
  suites: [
    {
      title: 'a.spec.ts',
      specs: [
        { title: 'plain pass', file: 'a.spec.ts', tests: [{ projectName: 'chromium', status: 'expected' }] },
        { title: 'plain fail', file: 'a.spec.ts', tests: [{ projectName: 'chromium', status: 'unexpected' }] },
      ],
      suites: [
        {
          title: 'inner',
          specs: [{ title: 'late', file: 'a.spec.ts', tests: [{ projectName: 'webkit', status: 'flaky' }] }],
        },
      ],
    },
    {
      title: 'b.spec.ts',
      specs: [
        { title: 'slow', file: 'b.spec.ts', tests: [{ projectName: 'Mobile Safari', status: 'flaky' }] },
        { title: 'off', file: 'b.spec.ts', tests: [{ projectName: 'Mobile Safari', status: 'skipped' }] },
      ],
    },
  ],
}
const noFlaky = { stats: { expected: 1, unexpected: 0, flaky: 0, skipped: 0, duration: 1000 }, suites: [{ title: 'a.spec.ts', specs: [{ title: 'ok', file: 'a.spec.ts', tests: [{ projectName: 'chromium', status: 'expected' }] }] }] }

describe('run — 로그와 실행 요약에 내는 것', () => {
  let dir: string
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-summary-'))
  })
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))
  const write = (name: string, body: unknown) => {
    fs.writeFileSync(path.join(dir, name), typeof body === 'string' ? body : JSON.stringify(body))
    return path.join(dir, name)
  }

  it('logs the count line and one warning per retried-then-passed test, and only for those', () => {
    const logs: string[] = []
    run(write('r.json', twoFlaky), 'e2e (x)', { log: (l: string) => logs.push(l), summaryFile: path.join(dir, 's.md') })
    expect(logs[0]).toBe('e2e (x): 통과 2 · 실패 1 · 건너뜀 1 · 재시도 끝에 통과 2 (61초)')
    expect(logs.slice(1)).toEqual([
      '::warning title=재시도 끝에 통과::webkit · a.spec.ts · inner › late',
      '::warning title=재시도 끝에 통과::Mobile Safari · b.spec.ts · slow',
    ])
  })

  it('writes the same names into the run summary file, under the count line', () => {
    const summaryFile = path.join(dir, 's.md')
    run(write('r.json', twoFlaky), 'e2e (x)', { log: () => {}, summaryFile })
    const md = fs.readFileSync(summaryFile, 'utf8')
    expect(md).toContain('### e2e (x): 통과 2 · 실패 1 · 건너뜀 1 · 재시도 끝에 통과 2 (61초)')
    expect(md).toContain('- 재시도 끝에 통과: `webkit` a.spec.ts — inner › late')
    expect(md).toContain('- 재시도 끝에 통과: `Mobile Safari` b.spec.ts — slow')
    expect(md).not.toContain('plain fail')
    expect(md).not.toContain('off')
  })

  it('adds no warning and no list item when nothing was retried', () => {
    const logs: string[] = []
    const summaryFile = path.join(dir, 's.md')
    run(write('r.json', noFlaky), 'e2e (x)', { log: (l: string) => logs.push(l), summaryFile })
    expect(logs).toEqual(['e2e (x): 통과 1 · 실패 0 · 건너뜀 0 · 재시도 끝에 통과 0 (1초)'])
    expect(fs.readFileSync(summaryFile, 'utf8').trim().split('\n')).toHaveLength(1)
  })

  it('says the report could not be read — missing file or broken JSON — and still writes the summary line', () => {
    for (const file of [path.join(dir, 'nope.json'), write('bad.json', '{not json')]) {
      const logs: string[] = []
      const summaryFile = path.join(dir, `s-${path.basename(file)}.md`)
      run(file, 'e2e (x)', { log: (l: string) => logs.push(l), summaryFile })
      expect(logs).toEqual(['e2e (x): 보고서를 읽지 못했다'])
      expect(fs.readFileSync(summaryFile, 'utf8')).toContain('### e2e (x): 보고서를 읽지 못했다')
    }
  })

  it('writes no summary file when none is given', () => {
    run(write('r.json', twoFlaky), 'e2e (x)', { log: () => {}, summaryFile: undefined })
    expect(fs.existsSync(path.join(dir, 's.md'))).toBe(false)
  })

  // 스크립트를 실제로 실행한다 — main()의 호출 · 인자 순서 · 환경 변수 · 종료 코드까지 한 번에 본다(CI 단계가 하는 그대로).
  describe('as a command (what the CI step runs)', () => {
    const script = path.resolve(__dirname, '../../scripts/e2e-summary.mjs')
    const exec = (file: string, summaryFile: string) =>
      spawnSync(process.execPath, [script, file, 'e2e (cmd)'], { encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: summaryFile } })

    it('prints the line and the warnings, appends to GITHUB_STEP_SUMMARY, and exits 0', () => {
      const summaryFile = path.join(dir, 's.md')
      const r = exec(write('r.json', twoFlaky), summaryFile)
      expect(r.status).toBe(0)
      expect(r.stdout).toContain('e2e (cmd): 통과 2 · 실패 1 · 건너뜀 1 · 재시도 끝에 통과 2 (61초)')
      expect(r.stdout).toContain('::warning title=재시도 끝에 통과::webkit · a.spec.ts · inner › late')
      expect(fs.readFileSync(summaryFile, 'utf8')).toContain('- 재시도 끝에 통과: `Mobile Safari` b.spec.ts — slow')
    })

    it('exits 0 even when the report is missing — the playwright step already judged — and says so', () => {
      const r = exec(path.join(dir, 'nope.json'), path.join(dir, 's.md'))
      expect(r.status).toBe(0)
      expect(r.stdout).toContain('e2e (cmd): 보고서를 읽지 못했다')
    })
  })
})
