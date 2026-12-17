import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { fireEvent, render, screen } from '@testing-library/react'
import { SiteNav } from '@/components/site/SiteNav'

vi.mock('next/navigation', () => ({ usePathname: () => '/posts/hello/' }))

// jsdom에는 matchMedia가 없다 — 접힌 폭 질의(not all and (min-width: 345px), globals.css의 접힘 경계와 같은 꼴)의 변화를 손으로 쏠 수 있게 스텁한다.
// 이 질의가 참이면 접힌 폭, 거짓이면 한 줄 폭이다. 다른 꼴의 질의는 늘 거짓으로 돌려 컴포넌트가 질의를 바꿔 쓰면 아래 시험이 실패한다.
let wideNow = false
let onWideChange: (() => void) | undefined
beforeEach(() => {
  wideNow = false
  onWideChange = undefined
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query === 'not all and (min-width: 345px)' && !wideNow
    },
    addEventListener: (_: string, fn: () => void) => {
      onWideChange = fn
    },
    removeEventListener: () => {
      onWideChange = undefined
    },
  }))
})
afterEach(() => vi.unstubAllGlobals())

describe('SiteNav', () => {
  it('marks the blog tab current on a post', () => {
    render(<SiteNav />)
    // 탭 상자는 닫힌 popover라 jsdom이 접근 불가로 본다 — hidden: true로 찾는다
    expect(screen.getByRole('link', { name: '블로그', hidden: true }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: '작업', hidden: true }).getAttribute('aria-current')).toBeNull()
    expect(screen.getByRole('link', { name: 'Joonangler' }).getAttribute('href')).toBe('/')
  })
  // 탭은 셋이다 — 서비스 · 문의로 가는 링크가 남으면 이 시험이 실패한다
  it('has exactly three tabs and no link to the removed screens', () => {
    const { container } = render(<SiteNav />)
    const tabs = [...container.querySelectorAll<HTMLAnchorElement>('#site-nav-tabs a')]
    expect(tabs.map((a) => a.textContent)).toEqual(['작업', '블로그', '소개'])
    expect(container.querySelector('a[href^="/services"], a[href^="/contact"]')).toBeNull()
  })
  // 여닫기는 브라우저의 popover가 한다 — jsdom에는 없으므로 브라우저가 쏘는 toggle 이벤트를 흉내 낸다.
  const toggle = (el: HTMLElement, newState: 'open' | 'closed') => fireEvent(el, Object.assign(new Event('toggle'), { newState }))

  it('declares the menu button as the popover invoker and starts without an expanded claim in the markup', () => {
    const html = renderToString(<SiteNav />)
    expect(html).toMatch(/<button[^>]*popovertarget="site-nav-tabs"/i)
    expect(html).toMatch(/<div[^>]*id="site-nav-tabs"[^>]*popover="auto"/i)
    expect(html).not.toMatch(/aria-expanded/) // 스크립트 없이 열리는 동안 거짓 「닫힘」을 알리지 않는다
  })
  it('follows the popover state in aria-expanded', () => {
    const { container } = render(<SiteNav />)
    const btn = screen.getByRole('button', { name: '메뉴' })
    const panel = container.querySelector<HTMLElement>('#site-nav-tabs')!
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    toggle(panel, 'open')
    expect(btn.getAttribute('aria-expanded')).toBe('true')
    toggle(panel, 'closed')
    expect(btn.getAttribute('aria-expanded')).toBe('false')
  })
  it('closes an open panel when a tab is followed', () => {
    const { container } = render(<SiteNav />)
    const panel = container.querySelector<HTMLElement>('#site-nav-tabs')!
    const hide = vi.fn()
    panel.hidePopover = hide
    vi.spyOn(panel, 'matches').mockReturnValue(true) // 열려 있다
    fireEvent.click(screen.getByRole('link', { name: '작업', hidden: true }))
    expect(hide).toHaveBeenCalledTimes(1)
  })
  it('does not touch a panel that is not open when a tab is followed', () => {
    const { container } = render(<SiteNav />)
    const panel = container.querySelector<HTMLElement>('#site-nav-tabs')!
    const hide = vi.fn()
    panel.hidePopover = hide
    vi.spyOn(panel, 'matches').mockReturnValue(false) // 넓은 화면의 닫힌 채 펼친 한 줄
    fireEvent.click(screen.getByRole('link', { name: '작업', hidden: true }))
    expect(hide).not.toHaveBeenCalled()
  })
  it('closes an open panel when the screen grows past the folded layout, not otherwise', () => {
    const { container } = render(<SiteNav />)
    const panel = container.querySelector<HTMLElement>('#site-nav-tabs')!
    const hide = vi.fn()
    panel.hidePopover = hide
    vi.spyOn(panel, 'matches').mockReturnValue(true) // 열려 있다
    wideNow = false // 접힌 화면 안에서의 변화는 건드리지 않는다
    onWideChange!()
    expect(hide).not.toHaveBeenCalled()
    wideNow = true
    onWideChange!()
    expect(hide).toHaveBeenCalledTimes(1)
  })
  it('stops listening when it unmounts', () => {
    const { unmount } = render(<SiteNav />)
    expect(onWideChange).toBeTypeOf('function')
    unmount()
    expect(onWideChange).toBeUndefined()
  })
})
