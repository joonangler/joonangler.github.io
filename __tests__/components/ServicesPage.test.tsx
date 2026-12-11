import fs from 'fs'
import os from 'os'
import path from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import ServicesPage, { generateMetadata } from '@/app/services/page'
import { PageBand } from '@/components/site/PageBand'
import { ServicesList } from '@/components/services/ServicesList'
import { SERVICES_PAGE } from '@/content/site'
import { getAllServices } from '@/lib/services'
import { servicesCopy as copy } from '../helpers/servicesCopy'

// jsdom의 next/link는 trailingSlash를 몰라 href 끝의 /를 뗀다 — 끝 슬래시는 빼고 견준다.
const href = (el: HTMLElement) => el.getAttribute('href')!.replace(/\/$/, '')

// 시험이 만든 빈 폴더는 끝나면 지운다
const temps: string[] = []
const emptyDir = (prefix: string) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix))
  temps.push(d)
  return d
}
afterEach(() => {
  vi.unstubAllEnvs()
  for (const d of temps.splice(0)) fs.rmSync(d, { recursive: true, force: true })
})

describe('PageBand', () => {
  it('draws the title as the h1 with a lead and a decorative canvas', () => {
    render(<PageBand title="서비스" lead="한 문장" />)
    expect(screen.getByRole('heading', { level: 1, name: '서비스' })).toBeTruthy()
    expect(screen.getByText('한 문장')).toBeTruthy()
    expect(document.querySelector('canvas')!.className).toContain('dot-mask-band')
  })
})

describe('ServicesPage', () => {
  it('has the h1 서비스', () => {
    render(<ServicesPage />)
    expect(screen.getByRole('heading', { level: 1, name: '서비스' })).toBeTruthy()
  })

  it('lists service cards in fixture order', () => {
    render(<ServicesPage />)
    const cards = screen
      .getAllByRole('link')
      .map(href)
      .filter((h) => h.startsWith('/services/'))
    expect(cards).toEqual(['/services/alpha', '/services/beta'])
  })

  it('each service card link is named by the service, not by the price', () => {
    render(<ServicesPage />)
    const alpha = screen.getByRole('link', { name: /^알파 서비스/ })
    expect(alpha).toBeTruthy()
    expect(screen.getByRole('link', { name: /^베타 서비스/ })).toBeTruthy()
  })

  it('does not hide the first-screen cards behind the scroll reveal — they are the LCP on a phone', () => {
    render(<ServicesPage />)
    const card = screen.getAllByRole('link').find((a) => href(a).startsWith('/services/'))!
    expect(card.closest('.rise-in')).toBeNull()
  })

  it('has exactly one link to contact', () => {
    render(<ServicesPage />)
    expect(screen.getAllByRole('link').filter((a) => href(a) === '/contact')).toHaveLength(1)
  })
})

describe('ServicesList', () => {
  it('writes four working principles as an unnumbered list', () => {
    render(<ServicesList services={getAllServices()} copy={copy} />)
    const heading = screen.getByRole('heading', { name: '일하는 방식' })
    const list = heading.closest('section')!.querySelector('ul, ol')!
    expect(list.tagName).toBe('UL')
    expect(within(list as HTMLElement).getAllByRole('listitem')).toHaveLength(4)
  })

  it('writes two things it does not do', () => {
    render(<ServicesList services={getAllServices()} copy={copy} />)
    const heading = screen.getByRole('heading', { name: '하지 않는 일' })
    const list = heading.closest('section')!.querySelector('ul')!
    expect(within(list as HTMLElement).getAllByRole('listitem')).toHaveLength(2)
  })

  it('skips the principles and not-done sections while their lists are empty', () => {
    const { container } = render(<ServicesList services={getAllServices()} copy={{ ...copy, principles: [], notDone: [] }} />)
    expect([...container.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(['서비스 목록', copy.contactLine.text])
  })
})

describe('ServicesPage with no service', () => {
  beforeEach(() => vi.stubEnv('SERVICES_DIR', emptyDir('no-services-')))

  // 띠를 없앴다 — 제목과 한 문장이 아래 구역의 보이는 글이 된다(숨긴 제목이 아니다)
  it('writes the title as a visible h1 and the pending line, with no band', () => {
    expect(SERVICES_PAGE.pendingLead.text).not.toBe(SERVICES_PAGE.intro.text)
    const { container } = render(<ServicesPage />)
    const h1 = screen.getByRole('heading', { level: 1, name: '서비스' })
    expect(h1.classList.contains('sr-only')).toBe(false)
    expect(screen.getByText('서비스를 준비하고 있습니다.')).toBeTruthy()
    expect(screen.queryByText(SERVICES_PAGE.intro.text)).toBeNull()
    expect(container.querySelector('.page-band')).toBeNull()
    expect(container.querySelector('canvas')).toBeNull()
  })

  // 단추도 채널 링크도 없다 — 문의 한 줄은 글자뿐이다(사용자 지시). 서비스 카드도 없다
  it('draws the contact sentence as text only: no button, no link, no card', () => {
    const { container } = render(<ServicesPage />)
    expect(screen.getByText('궁금한 것은 문의로 알려 주세요')).toBeTruthy()
    expect(container.querySelectorAll('a, button')).toHaveLength(0)
    expect(screen.queryByRole('link', { name: '문의하기' })).toBeNull()
    expect(container.querySelector('.svc-card, .contact-line')).toBeNull()
    expect(container.querySelectorAll('h2')).toHaveLength(0)
  })

  it('describes the page with the pending line', () => {
    expect(generateMetadata().description).toBe('서비스를 준비하고 있습니다.')
  })

  // 첫 화면 안이다 — 스크롤 등장을 걸면 하이드레이션까지 제목이 잘려 있다(LCP)
  it('draws everything without scroll reveal, since it is the first screen', () => {
    const { container } = render(<ServicesPage />)
    expect(container.querySelectorAll('.reveal, .rise-in')).toHaveLength(0)
  })
})

describe('ServicesPage while services exist', () => {
  it('describes the page with the list line', () => {
    expect(generateMetadata().description).toBe(SERVICES_PAGE.intro.text)
  })

  // 문의 한 줄의 문장만 바뀌었다(사용자 답 2026-12-11) — 단추와 채널은 그대로다
  it('writes the new contact sentence with its button when services exist', () => {
    const { container } = render(<ServicesPage />)
    expect(container.querySelector('.contact-line h2')!.textContent).toBe('궁금한 것은 문의로 알려 주세요')
    expect(screen.getAllByRole('link').filter((a) => href(a) === '/contact')).toHaveLength(1)
  })

  // 띠는 서비스가 있을 때의 화면에 남는다
  it('keeps the band with the list line while services exist', () => {
    const { container } = render(<ServicesPage />)
    expect(container.querySelector('.page-band h1')!.textContent).toBe('서비스')
    expect(screen.getByText(SERVICES_PAGE.intro.text)).toBeTruthy()
  })

  // 서비스가 있을 때의 문의 한 줄은 카드 아래라 첫 화면 밖이다 — 스크롤 등장이 그대로 있다(0건 판에서만 끈다)
  it('keeps the scroll reveal on the contact line below the cards', () => {
    const { container } = render(<ServicesPage />)
    const line = container.querySelector('.contact-line')!
    expect(line.querySelectorAll('h2.reveal')).toHaveLength(1)
    expect(line.querySelectorAll('.rise-in')).toHaveLength(1)
  })
})
