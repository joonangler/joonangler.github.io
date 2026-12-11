import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ContactPage from '@/app/contact/page'

afterEach(() => vi.unstubAllEnvs())

describe('ContactPage', () => {
  it('shows the lead as a band, the address and the channels', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', 'someone@example.com')
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    render(<ContactPage />)
    expect(screen.getByRole('heading', { level: 1, name: '문의' })).toBeTruthy()
    expect(screen.getByText('하려는 일을 알려 주세요')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'someone@example.com' }).getAttribute('href')).toBe('mailto:someone@example.com')
    expect(screen.getByRole('link', { name: 'GitHub' }).getAttribute('href')).toBe('https://github.com/example')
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
