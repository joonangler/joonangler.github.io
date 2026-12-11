import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ContactPage, { generateMetadata } from '@/app/contact/page'
import { CONTACT_PAGE } from '@/content/site'
import { SITE_CONFIG } from '@/lib/constants'

afterEach(() => vi.unstubAllEnvs())

// 띠 문장은 지우기 전 글자 그대로 적는다 — 문안 객체를 읽으면 객체가 틀려도 통과한다
const OLD_LEAD = '하려는 일을 알려 주세요'

describe('ContactPage', () => {
  it('shows the address and the channels under a hidden h1, with no band', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', 'someone@example.com')
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    const { container } = render(<ContactPage />)
    const h1 = screen.getByRole('heading', { level: 1, name: '문의' })
    expect(h1.classList.contains('sr-only')).toBe(true)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(container.querySelector('.page-band')).toBeNull()
    expect(container.firstElementChild!.classList.contains('page-clear')).toBe(true)
    expect(screen.queryByText(OLD_LEAD)).toBeNull()
    expect(container.textContent).not.toContain(OLD_LEAD)
    expect(screen.getByRole('link', { name: 'someone@example.com' }).getAttribute('href')).toBe('mailto:someone@example.com')
    expect(screen.getByRole('link', { name: 'GitHub' }).getAttribute('href')).toBe('https://github.com/example')
  })

  it('has dropped the band sentence from the content data, and the meta description falls back to the site default', () => {
    expect(Object.keys(CONTACT_PAGE)).toEqual(['title'])
    const meta = generateMetadata()
    expect(meta.description).toBe(SITE_CONFIG.description)
    expect(meta.description).not.toBe(OLD_LEAD)
  })

  // 아직 일을 받지 않는다 — 접수 안내(적으면 좋은 것 · 상담)는 화면에 없다. 글자는 지우기 전 문장 그대로 찾는다
  it('has no intake guidance: no hints heading, no hint list, no consult line', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', 'someone@example.com')
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    const { container } = render(<ContactPage />)
    expect(screen.queryByRole('heading', { name: '보낼 때 적으면 좋은 것' })).toBeNull()
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
    for (const h of ['증상 화면', '오류 메시지', '소스', '쓴 도구', '배포할 곳']) expect(screen.queryByText(h)).toBeNull()
    expect(container.textContent).not.toContain('상담')
    expect(container.textContent).not.toContain('결제')
    expect(container.querySelector('.contact-hints, .contact-consult')).toBeNull()
  })

  it('does not hide the address behind the scroll reveal — it is the LCP on a phone', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', 'someone@example.com')
    render(<ContactPage />)
    expect(screen.getByRole('link', { name: 'someone@example.com' }).closest('.rise-in')).toBeNull()
  })

  it('draws no address block when none is set (dev) — nothing is faked', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', '')
    render(<ContactPage />)
    expect(screen.queryByRole('link', { name: /@/ })).toBeNull()
    expect(screen.queryByRole('button', { name: '복사' })).toBeNull()
  })
})
