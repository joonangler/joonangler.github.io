import { describe, expect, it } from 'vitest'
import { NAV_ITEMS, getActiveNavId, getNavItems, isNavReady } from '@/lib/site'

describe('site nav', () => {
  it('lists exactly three ready tabs in order', () => {
    expect(getNavItems().map((i) => i.label)).toEqual(['작업', '블로그', '소개'])
    expect(getNavItems().map((i) => i.href)).toEqual(['/work/', '/posts/', '/about/'])
  })
  it('knows which tabs are ready', () => {
    expect(isNavReady('work')).toBe(true)
    expect(isNavReady('about')).toBe(true)
    expect(isNavReady('blog')).toBe(true)
  })
  // 탭이 다 켜지면 실제 목록으로는 거름을 볼 수 없다 — 꺼진 탭을 넣은 목록으로 본다
  it('leaves out a tab that is not ready', () => {
    const off = { id: 'about', label: '소개', href: '/about/', ready: false } as const
    expect(getNavItems([NAV_ITEMS[0], off]).map((i) => i.id)).toEqual(['work'])
  })
  it.each([
    ['/posts/', 'blog'],
    ['/posts/hello/', 'blog'],
    ['/tags/x/', 'blog'],
    ['/series/s/', 'blog'],
    ['/search/', 'blog'],
    ['/work/', 'work'],
    ['/work/homepage/', 'work'],
    ['/about/', 'about'],
    ['/', null],
    // 지운 두 화면의 주소는 어느 탭에도 속하지 않는다
    ['/services/', null],
    ['/contact/', null],
    ['/work-old/', null], // 접두어는 경로 조각 단위로 본다
  ])('active tab of %s is %s', (p, id) => expect(getActiveNavId(p)).toBe(id))
})
