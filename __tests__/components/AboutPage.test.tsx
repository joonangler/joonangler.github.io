import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import AboutPage, { generateMetadata } from '@/app/about/page'
import { AboutSections } from '@/components/about/AboutSections'
import type { Channel } from '@/lib/channels'

afterEach(() => vi.unstubAllEnvs())

// 화면의 글은 확정 문안의 글자 그대로 적는다 — 문안 객체를 읽으면 객체가 틀려도 통과한다
const BIO = '바다 루어 낚시를 즐기며, 소프트웨어 엔지니어링 전반과 수익화에 관심이 많습니다.'
const STATEMENT =
  '안정적인 시스템과 높은 품질의 소프트웨어를 지향하며, 그것이 비즈니스와 사용자에게 가치를 전달하고 실제로 쓰이게 하는 일에 집중합니다. 그리고 기술과 제품 사이에서 고민하고 배운 것들을 기록합니다.'
const ALT = '바다에서 낚은 오징어를 들고 있는 모습'
// 이력 열네 줄의 이름(새 것이 위). 줄 수와 순서를 함께 본다 — 한 줄이 빠지거나 자리가 바뀌면 실패한다
const NAMES = [
  '개인 홈페이지',
  '바다 수온 지도 서비스 (온도비치)',
  '개인 블로그 제작',
  '정보처리기사 취득',
  '백엔드 개발 과정 수료',
  '소프트웨어 개발사',
  '뷰티 기기 연동 앱',
  '유통 상품 정보 시연 앱',
  '유소년 체력 관리 앱',
  '유동 인구 분석 서비스 웹',
  '제품 매뉴얼 관리 웹',
  '가상 피팅 시연 앱',
  '암호화폐 지갑 앱',
  '커피 전문점 매장 · 주문 관리 앱',
]

const gh: Channel = { id: 'github', name: 'GitHub', href: 'https://github.com/example' }
const MAIL = 'someone@example.com'
const draw = (channels: Channel[] = [gh], email = MAIL) => render(<AboutSections channels={channels} email={email} />)

describe('AboutSections — profile band and statement', () => {
  it('draws the photo, the name (not a heading), the short bio and the statement as written', () => {
    const { container } = draw()
    const img = screen.getByRole('img', { name: ALT })
    expect(img.getAttribute('src')).toBe('/images/about-portrait.jpg')
    expect([img.getAttribute('width'), img.getAttribute('height')]).toEqual(['420', '588'])
    expect(container.querySelector('.about-name')!.textContent).toBe('Joonangler')
    expect(screen.queryByRole('heading', { name: 'Joonangler' })).toBeNull()
    expect(container.querySelector('.about-bio')!.textContent).toBe(BIO)
    expect(container.querySelector('.about-statement')!.textContent).toBe(STATEMENT)
  })

  it('has one section heading, 이력, and none of the old sections', () => {
    draw()
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['이력'])
    for (const gone of ['하는 일', 'AI를 쓰는 방식', '다루는 기술', '연락 · 채널']) {
      expect(screen.queryByRole('heading', { name: gone })).toBeNull()
    }
  })

  it('puts the mail word first, then every channel as a word link — no address text, no channel notes', () => {
    const { container } = draw()
    const links = container.querySelector('.about-links')!
    // 스크립트 없는 판의 메일 링크와 스크립트 판의 단추가 모두 「이메일」 한 낱말이다
    const mailto = screen.getByRole('link', { name: '이메일' })
    expect(mailto.getAttribute('href')).toBe(`mailto:${MAIL}`)
    expect(screen.getAllByRole('button', { name: '이메일' })).toHaveLength(1)
    const github = screen.getByRole('link', { name: 'GitHub' })
    expect([github.getAttribute('href'), github.getAttribute('target'), github.getAttribute('rel')]).toEqual([
      'https://github.com/example',
      '_blank',
      'noopener noreferrer',
    ])
    expect(links.contains(mailto) && links.contains(github)).toBe(true)
    expect(mailto.compareDocumentPosition(github) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(container.textContent).not.toContain(MAIL)
    expect(container.textContent).not.toContain('공개한 코드')
  })

  it('keeps the channels when there is no mail value, and drops the links row when there is nothing', () => {
    const { container, unmount } = draw([gh], '')
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull()
    expect(screen.queryByRole('button', { name: '이메일' })).toBeNull()
    expect(screen.getByRole('link', { name: 'GitHub' })).toBeTruthy()
    unmount()
    const empty = draw([], '')
    expect(empty.container.querySelector('.about-links')).toBeNull()
    expect(empty.container.querySelector('.about-name')).not.toBeNull() // 띠는 남는다 — 0개로 통과하지 않게
  })

  // 모두 첫 화면에서 이어지는 내용이다 — 숨김이 하이드레이션까지 글자를 잘라 두지 않게
  it('puts no scroll reveal on the page', () => {
    const { container } = draw()
    expect(container.querySelector('.about-history')).not.toBeNull()
    expect(container.querySelectorAll('.reveal, .rise-in')).toHaveLength(0)
  })
})

describe('AboutSections — history', () => {
  it('draws fourteen rows in order, the eight projects nested in the company row', () => {
    const { container } = draw()
    const rows = [...container.querySelectorAll('.history-row')]
    expect(rows.map((r) => r.querySelector('.history-name')!.textContent)).toEqual(NAMES)
    const top = container.querySelector('.about-history > .history-list')!
    expect(top.querySelectorAll(':scope > li')).toHaveLength(6)
    const company = [...top.querySelectorAll(':scope > li')].find((li) => li.querySelector('.history-name')!.textContent === '소프트웨어 개발사')!
    const nested = company.querySelector(':scope > ul')!
    expect(nested.getAttribute('role')).toBe('list')
    expect([...nested.querySelectorAll(':scope > li .history-name')].map((n) => n.textContent)).toEqual(NAMES.slice(6))
  })

  it('tags only the six non-project rows, with plain labels', () => {
    const { container } = draw()
    const rows = [...container.querySelectorAll('.history-row')]
    expect(rows.map((r) => r.querySelector('.history-kind')?.textContent ?? null)).toEqual([
      '개인',
      '개인',
      '개인',
      '자격',
      '교육',
      '회사',
      ...Array(8).fill(null),
    ])
  })

  it('links two rows with 작업 → to their work cases, each with its own accessible name', () => {
    draw()
    const more = screen.getAllByRole('link', { name: /작업 보기$/ })
    expect(more.map((a) => a.textContent)).toEqual(['작업 →', '작업 →'])
    // next/link는 시험 환경에서 끝 슬래시를 뗀다(설정이 반영되지 않는다) — 떼고 견준다
    expect(more.map((a) => [a.getAttribute('aria-label'), a.getAttribute('href')!.replace(/\/$/, '')])).toEqual([
      ['개인 홈페이지 작업 보기', '/work/homepage'],
      ['온도비치 작업 보기', '/work/ondobeach'],
    ])
    expect(screen.getAllByRole('link', { name: /작업/ })).toHaveLength(2)
  })

  it('draws one decorative rail per row, hidden from assistive technology, with one dot each', () => {
    const { container } = draw()
    const rails = [...container.querySelectorAll('.history-rail')]
    expect(rails).toHaveLength(14)
    expect(rails.every((r) => r.getAttribute('aria-hidden') === 'true')).toBe(true)
    expect(rails.map((r) => r.querySelectorAll('.history-rail__dot').length)).toEqual(Array(14).fill(1))
    // 장식은 글자를 갖지 않는다 — 이름의 글자가 그대로 읽힌다
    expect(rails.every((r) => r.textContent === '')).toBe(true)
  })
})

describe('about page', () => {
  // 메일 값은 환경값에서 읽는다 — 값이 있으면 메일 링크 하나와 단추 하나, 없으면 둘 다 없다
  it('draws the mail word once when the mail value is set', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', MAIL)
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    const { container } = render(AboutPage())
    expect(container.querySelectorAll('a[href^="mailto:"]')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: '이메일' })).toHaveLength(1)
  })
  it('draws no mail word when the mail value is empty', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', '')
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    const { container } = render(AboutPage())
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull()
    expect(screen.queryByRole('button', { name: '이메일' })).toBeNull()
  })
  // 띠를 없앤 화면이다 — 제목은 화면에서 숨긴 h1로 남아 제목 구조를 지킨다. .page-clear는 블로그 정렬 시험이 위 여백을 읽는 래퍼다
  it('keeps the title as the one hidden h1 inside .page-clear and draws no band', () => {
    const { container } = render(AboutPage())
    const h1 = screen.getAllByRole('heading', { level: 1 })
    expect(h1.map((h) => h.textContent)).toEqual(['소개'])
    expect(h1[0].classList.contains('sr-only')).toBe(true)
    expect(h1[0].closest('.page-clear')).not.toBeNull()
    expect(container.querySelector('.page-band')).toBeNull()
    expect(container.querySelector('canvas')).toBeNull()
  })
  it('describes the page with the first sentence of the statement', () => {
    expect(generateMetadata().description).toBe(
      '안정적인 시스템과 높은 품질의 소프트웨어를 지향하며, 그것이 비즈니스와 사용자에게 가치를 전달하고 실제로 쓰이게 하는 일에 집중합니다.',
    )
  })
})
