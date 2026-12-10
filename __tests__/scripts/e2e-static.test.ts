import fs from 'fs'
import os from 'os'
import path from 'path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { findStaticSpecs, judgeRun, resolveStatic } from '../../scripts/e2e-static.mjs'

let dir: string
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-static-'))
})
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

const write = (rel: string, body = '') => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true })
  fs.writeFileSync(path.join(dir, rel), body)
}

describe('resolveStatic — 정적 내보내기를 GitHub Pages처럼 낸다', () => {
  beforeEach(() => {
    write('index.html', 'home')
    write('search/index.html', 'search')
    write('404.html', 'missing')
    write('robots.txt', 'robots')
  })

  it('serves a folder index', () => {
    expect(resolveStatic(dir, '/search/')).toEqual({ status: 200, file: path.join(dir, 'search/index.html') })
    expect(resolveStatic(dir, '/')).toEqual({ status: 200, file: path.join(dir, 'index.html') })
  })

  it('redirects a folder without its trailing slash', () => {
    expect(resolveStatic(dir, '/search')).toEqual({ status: 301, location: '/search/' })
  })

  it('serves a plain file', () => {
    expect(resolveStatic(dir, '/robots.txt')).toEqual({ status: 200, file: path.join(dir, 'robots.txt') })
  })

  it('answers an unknown path with 404.html', () => {
    expect(resolveStatic(dir, '/nope/')).toEqual({ status: 404, file: path.join(dir, '404.html') })
  })

  it('never leaves the output folder', () => {
    expect(resolveStatic(dir, '/../secret').status).toBe(403)
    expect(resolveStatic(dir, '/%2e%2e/secret').status).toBe(403)
  })

  it('decodes Korean paths', () => {
    write('tags/시험/index.html', 'tag')
    expect(resolveStatic(dir, `/tags/${encodeURIComponent('시험')}/`).status).toBe(200)
  })
})

describe('findStaticSpecs — 운영 빌드에서만 뜻이 있다고 밝힌 시험 파일을 찾는다', () => {
  it('returns the spec files that mention E2E_STATIC, sorted', () => {
    write('b.spec.ts', "test.skip(!process.env.E2E_STATIC, 'x')")
    write('a.spec.ts', 'if (process.env.E2E_STATIC) {}')
    write('plain.spec.ts', "test('x', () => {})")
    write('helpers/E2E_STATIC.ts', 'E2E_STATIC')
    write('notes.md', 'E2E_STATIC')
    expect(findStaticSpecs(dir)).toEqual(['a.spec.ts', 'b.spec.ts'])
  })
})

describe('judgeRun — 건너뜀이 0이고 통과가 있어야 통과다', () => {
  const stats = (over: Partial<{ expected: number; unexpected: number; skipped: number; flaky: number }>) => ({
    expected: 3,
    unexpected: 0,
    skipped: 0,
    flaky: 0,
    ...over,
  })

  it('passes a clean run', () => {
    expect(judgeRun(0, stats({}))).toEqual({ ok: true, message: '통과 3 · 실패 0 · 건너뜀 0' })
  })

  it('fails when anything was skipped even though playwright exited 0', () => {
    const r = judgeRun(0, stats({ skipped: 1 }))
    expect(r.ok).toBe(false)
    expect(r.message).toContain('건너뜀 1')
  })

  it('fails when nothing ran', () => {
    expect(judgeRun(0, stats({ expected: 0 })).ok).toBe(false)
  })

  it('fails on a playwright failure', () => {
    expect(judgeRun(1, stats({ unexpected: 1 })).ok).toBe(false)
  })

  it('fails when the report is missing', () => {
    expect(judgeRun(0, undefined).ok).toBe(false)
  })
})
