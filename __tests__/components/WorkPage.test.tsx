import path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import WorkPage from '@/app/work/page'

// jsdom의 next/link는 trailingSlash를 몰라 href 끝의 /를 뗀다 — 끝 슬래시는 빼고 견준다.
const href = (el: HTMLElement) => el.getAttribute('href')!.replace(/\/$/, '')
const oneOnlyDir = path.join(__dirname, '../fixtures/work-single')

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('WorkPage', () => {
  it('has the band title and a card per work in order, each a link with its kind', () => {
    render(<WorkPage />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('작업')
    const cards = screen.getAllByRole('link').filter((a) => href(a).startsWith('/work/'))
    expect(cards.map(href)).toEqual(['/work/one', '/work/two'])
    expect(cards[0].textContent).toContain('직접 운영')
    expect(cards[1].textContent).toContain('의뢰 작업')
    expect(cards[1].textContent).not.toContain('직접 운영')
  })
  it('one work is one wide card and no placeholder', () => {
    vi.stubEnv('WORK_DIR', oneOnlyDir)
    const { container } = render(<WorkPage />)
    expect(container.querySelectorAll('.work-card')).toHaveLength(1)
    expect(container.querySelector('.work-card--wide')).not.toBeNull()
  })
  it('loads the first-screen captures eagerly', () => {
    const { container } = render(<WorkPage />)
    expect(container.querySelectorAll('img')).toHaveLength(2) // 0개면 아래 반복이 아무것도 안 보고 통과한다
    for (const img of container.querySelectorAll('img')) expect(img.getAttribute('loading')).toBe('eager')
  })
})
