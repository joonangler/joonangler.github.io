import { describe, expect, it } from 'vitest'
import { collectTests, summarize } from '../../scripts/e2e-summary.mjs'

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
