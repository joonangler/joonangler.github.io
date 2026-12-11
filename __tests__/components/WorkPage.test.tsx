import path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import WorkPage, { generateMetadata } from '@/app/work/page'
import { SITE_CONFIG } from '@/lib/constants'

// jsdom의 next/link는 trailingSlash를 몰라 href 끝의 /를 뗀다 — 끝 슬래시는 빼고 견준다.
const href = (el: HTMLElement) => el.getAttribute('href')!.replace(/\/$/, '')
const oneOnlyDir = path.join(__dirname, '../fixtures/work-single')

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('WorkPage', () => {
  it('has a card per work in order, each a link with its kind', () => {
    render(<WorkPage />)
    const cards = screen.getAllByRole('link').filter((a) => href(a).startsWith('/work/'))
    expect(cards.map(href)).toEqual(['/work/one', '/work/two'])
    expect(cards[0].textContent).toContain('직접 운영')
    expect(cards[1].textContent).toContain('의뢰 작업')
    expect(cards[1].textContent).not.toContain('직접 운영')
  })
  // 띠를 없앴다 — 제목은 화면에서 숨긴 h1로 남고, 띠의 문장은 화면에서 빠진다
  it('keeps the title as the one hidden h1 and draws no band', () => {
    const { container } = render(<WorkPage />)
    const h1 = screen.getAllByRole('heading', { level: 1 })
    expect(h1.map((h) => h.textContent)).toEqual(['작업'])
    expect(h1[0].classList.contains('sr-only')).toBe(true)
    expect(container.querySelector('.page-band')).toBeNull()
    expect(container.querySelector('canvas')).toBeNull()
    expect(screen.queryByText('만든 것과 만든 까닭, 맡은 범위입니다.')).toBeNull()
  })
  it('describes the page with the site description, not a band sentence', () => {
    expect(generateMetadata().description).toBe(SITE_CONFIG.description)
  })
  it('uses the same equal-size grid as the home for two works', () => {
    const { container } = render(<WorkPage />)
    expect(container.querySelectorAll('.work-card')).toHaveLength(2)
    expect(container.querySelector('.works')!.classList.contains('works--equal')).toBe(true)
  })
  it('one work is one wide card and no placeholder', () => {
    vi.stubEnv('WORK_DIR', oneOnlyDir)
    const { container } = render(<WorkPage />)
    expect(container.querySelectorAll('.work-card')).toHaveLength(1)
    expect(container.querySelector('.work-card--wide')).not.toBeNull()
    expect(container.querySelector('.works--equal')).toBeNull()
  })
  it('loads the first-screen captures eagerly', () => {
    const { container } = render(<WorkPage />)
    expect(container.querySelectorAll('img')).toHaveLength(2) // 0개면 아래 반복이 아무것도 안 보고 통과한다
    for (const img of container.querySelectorAll('img')) expect(img.getAttribute('loading')).toBe('eager')
  })
})
