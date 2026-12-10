import path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getAllWork, getWorkBySlug, isTallShot, workHost, workKindLabel } from '@/lib/work'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('work', () => {
  it('reads fixture work in order with kind labels', () => {
    const w = getAllWork()
    expect(w.map((x) => x.slug)).toEqual(['one', 'two'])
    expect(workKindLabel(w[0].kind)).toBe('직접 운영')
    expect(workKindLabel(w[1].kind)).toBe('의뢰 작업')
  })
  it('keeps optional url and body', () => {
    const [one, two] = getAllWork()
    expect(one.url).toBe('https://example.com')
    expect(two.url).toBeUndefined()
    expect(two.body.trim()).toBe('본문입니다.')
  })

  it('reads the new fields', () => {
    const one = getWorkBySlug('one')!
    expect(one.why).not.toBe('')
    expect(one.stack.length).toBeGreaterThan(0)
    expect(one.shots.map(isTallShot)).toEqual([false, true])
    expect(one.body.trim()).not.toBe('')
  })
  it('keeps an alt text with commas whole', () => {
    expect(getWorkBySlug('one')!.shots[0].alt).toBe('첫째 화면 — 목록, 본문, 아래 막대')
  })
  it('finds nothing for an unknown slug', () => expect(getWorkBySlug('nope')).toBeNull())
  it('shows the host of the address', () => {
    expect(workHost('https://ondobeach.com')).toBe('ondobeach.com')
    expect(workHost('https://ondobeach.com/')).toBe('ondobeach.com')
  })
  it('accepts the valid fixtures', () => expect(getAllWork().map((w) => w.slug)).toEqual(['one', 'two']))
  it.each([
    ['missing-why', 'why'], // ① why: ''
    ['missing-role', 'role'], // ② role 없음
    ['empty-stack', 'stack'], // ③ stack: []
    ['non-string-stack', 'stack'], // ③ stack: [Next.js, 3]
    ['empty-shots', 'shots'], // ④ shots: []
    ['bad-src', 'src'], // ⑤ src: /work/other/a.jpg
    ['empty-alt', 'alt'], // ⑥ alt: ""
    ['bad-width', 'width'], // ⑦ width: 1.5
    ['bad-height', 'height'], // ⑧ height: 0
    ['empty-body', 'body'], // ⑨ 본문 없음
    ['unquoted-alt', '본문'], // ⑩ 한 줄 꼴, 따옴표 없는 쉼표 → 키 '본문': null
    ['extra-shot-key', 'caption'], // ⑩ caption: x
  ])('rejects %s naming the file and the field', (dir, field) => {
    vi.stubEnv('WORK_DIR', path.join(__dirname, '../fixtures/work-invalid', dir))
    expect(() => getAllWork()).toThrow(new RegExp(`${dir}\\.mdx: .*'${field}'`))
  })
})
