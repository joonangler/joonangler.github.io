import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BlogSectionNav } from '@/components/blog/BlogSectionNav'

const nav = vi.hoisted(() => ({ pathname: '/' }))
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }))

const current = () =>
  screen
    .getAllByRole('link')
    .filter((a) => a.getAttribute('aria-current') === 'page')
    .map((a) => a.textContent)

describe('BlogSectionNav', () => {
  beforeEach(() => {
    nav.pathname = '/'
  })

  it('marks only 시리즈 on a series page', () => {
    nav.pathname = '/series/sample-series/'
    render(<BlogSectionNav />)
    expect(current()).toEqual(['시리즈'])
  })
  it('marks only 글 on a post page', () => {
    nav.pathname = '/posts/hello/'
    render(<BlogSectionNav />)
    expect(current()).toEqual(['글'])
  })
  it('marks 태그 and 검색 on their pages', () => {
    nav.pathname = '/tags/x/'
    const { unmount } = render(<BlogSectionNav />)
    expect(current()).toEqual(['태그'])
    unmount()
    nav.pathname = '/search/'
    render(<BlogSectionNav />)
    expect(current()).toEqual(['검색'])
  })
  it('lists the four sections in a labelled blog landmark and draws no name row', () => {
    nav.pathname = '/posts/'
    render(<BlogSectionNav />)
    const landmark = screen.getByRole('navigation', { name: '블로그' })
    // jsdom에는 next.config의 trailingSlash가 없어 Link가 끝 슬래시를 뗀다 — 끝 슬래시는 무시하고 비교한다
    const links = [...landmark.querySelectorAll('a')]
    expect(links.map((a) => a.textContent)).toEqual(['글', '시리즈', '태그', '검색'])
    expect(links.map((a) => a.getAttribute('href')!.replace(/\/$/, ''))).toEqual(['/posts', '/series', '/tags', '/search'])
    // 이름 줄은 없다 — 링크는 구역 넷뿐이고 블로그 이름 글자가 어디에도 없다
    expect(screen.getAllByRole('link')).toHaveLength(4)
    expect(screen.queryByText('Joonangler.log')).toBeNull()
  })
  it('gives the links the site small-link look (.home-more), not a ruled header', () => {
    nav.pathname = '/posts/'
    const { container } = render(<BlogSectionNav />)
    for (const a of container.querySelectorAll('a')) expect(a.classList.contains('home-more')).toBe(true)
    expect(container.querySelector('[class*="border-b"]')).toBeNull()
  })
})
