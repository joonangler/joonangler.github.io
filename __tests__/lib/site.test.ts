import { describe, expect, it } from 'vitest'
import { NAV_ITEMS, getActiveNavId, getNavItems, isNavReady } from '@/lib/site'

describe('site nav', () => {
  it('lists ready tabs in order', () => {
    expect(getNavItems().map((i) => i.label)).toEqual(['서비스', '작업', '블로그', '소개', '문의'])
  })
  it('knows which tabs are ready', () => {
    expect(isNavReady('work')).toBe(true)
    expect(isNavReady('about')).toBe(true)
    expect(isNavReady('blog')).toBe(true)
  })
  // 탭이 다 켜지면 실제 목록으로는 거름을 볼 수 없다 — 꺼진 탭을 넣은 목록으로 본다
  it('leaves out a tab that is not ready', () => {
    const off = { id: 'about', label: '소개', href: '/about/', ready: false } as const
    expect(getNavItems([NAV_ITEMS[0], off]).map((i) => i.id)).toEqual(['services'])
  })
  it.each([
    ['/posts/', 'blog'],
    ['/posts/hello/', 'blog'],
    ['/tags/x/', 'blog'],
    ['/series/s/', 'blog'],
    ['/search/', 'blog'],
    ['/services/', 'services'],
    ['/services/web-app-fix/', 'services'],
    ['/about/', 'about'],
    ['/contact/', 'contact'],
    ['/', null],
    ['/services-old/', null],
  ])('active tab of %s is %s', (p, id) => expect(getActiveNavId(p)).toBe(id))
})
