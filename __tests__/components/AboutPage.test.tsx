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
// 이력 열네 줄(새 것이 위): [기간, 이름, 설명]. 설명이 없는 줄은 null. 확정 문안 표의 글자를 그대로 옮겨 적는다 —
// 기간 한 글자 · 설명의 띄어쓰기 하나가 바뀌어도, 줄이 빠지거나 자리가 바뀌어도 실패한다
const ROWS: [string, string, string | null][] = [
  ['2026.10 – 진행 중', '개인 홈페이지', '기존 블로그에 작업과 소개를 더해 홈페이지로 개편하고 확장합니다.'],
  ['2026.08', '바다 수온 지도 서비스 (온도비치)', '해수욕장과 해양 관측소의 수온 데이터를 모아 보여 주는 웹 서비스를 개발하고 배포했습니다.'],
  ['2025.10', '개인 블로그 제작', null],
  ['2024.06', '정보처리기사 취득', null],
  ['2023.12 – 2024.06', '백엔드 개발 과정 수료', '한화시스템 BEYOND SW 캠프에서 Java · Spring과 배포 자동화를 배웠습니다.'],
  ['2018.10 – 2023.04', '소프트웨어 개발사', '안드로이드 앱과 웹 프론트를 개발했습니다. 여러 프로젝트에서 정적 분석의 중대한 결함을 0건으로 줄이고, 모바일 접근성 품질인증을 받는 데 기여했습니다.'],
  ['2021.01 – 2023.02', '뷰티 기기 연동 앱', '피부 관리 기기의 사용 일정과 이력을 관리하는 앱에서 기기 통신(MQTT)과 회원 연동을 구현했습니다.'],
  ['2020.10 – 2020.11', '유통 상품 정보 시연 앱', 'QR 코드를 읽어 상품 정보를 불러오는 기능을 구현했습니다.'],
  ['2020.08 – 2020.09', '유소년 체력 관리 앱', '체력 측정 기록과 운동 처방을 관리하는 MVP 앱을 만들었습니다.'],
  ['2020.02 – 2020.07', '유동 인구 분석 서비스 웹', '지역별 활동 인원을 지도 위에 겹쳐 보여 주는 화면을 구현했습니다.'],
  ['2020.02 – 2020.03', '제품 매뉴얼 관리 웹', '사내 제품 매뉴얼을 등록하고 조회하는 화면을 구현했습니다.'],
  ['2019.11 – 2019.12', '가상 피팅 시연 앱', '3D 아바타에 옷을 입혀 보는 시연 앱에서 카메라 얼굴 인식을 구현했습니다.'],
  ['2019.05 – 2020.03', '암호화폐 지갑 앱', '소셜 로그인, 푸시 알림, 앱 설정 기능을 구현했습니다.'],
  ['2018.11 – 2019.03', '커피 전문점 매장 · 주문 관리 앱', '매장 관리자가 메뉴와 옵션을 관리하는 기능을 구현했습니다.'],
]
const NAMES = ROWS.map(([, name]) => name)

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
    // 「이메일」은 메일 링크 하나다 — 누르면 메일 작성이 열린다. 제목 · 본문을 미리 채우지 않고 새 탭으로 열지 않는다. 단추는 없다
    const mailto = screen.getByRole('link', { name: '이메일' })
    expect(mailto.getAttribute('href')).toBe(`mailto:${MAIL}`)
    expect(mailto.textContent).toBe('이메일')
    expect(mailto.hasAttribute('target')).toBe(false)
    expect(container.querySelectorAll('a[href^="mailto:"]')).toHaveLength(1)
    expect(container.querySelectorAll('button, [role="status"]')).toHaveLength(0)
    for (const gone of ['복사했습니다', '메일 주소를 복사했습니다', '이메일 주소 복사']) {
      expect(container.innerHTML).not.toContain(gone)
    }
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
    expect(screen.queryByRole('link', { name: '이메일' })).toBeNull()
    expect(screen.getByRole('link', { name: 'GitHub' })).toBeTruthy()
    unmount()
    const empty = draw([], '')
    expect(empty.container.querySelector('.about-links')).toBeNull()
    expect(empty.container.querySelector('.about-name')).not.toBeNull() // 띠는 남는다 — 0개로 통과하지 않게
  })

  // 프로필 띠와 문장은 쪽이 열릴 때의 CSS 애니메이션이라 스크롤 등장 클래스를 달지 않는다(하이드레이션을 기다리지 않는다)
  it('puts no scroll reveal on the band and the statement', () => {
    const { container } = draw()
    expect(container.querySelector('.about-band')).not.toBeNull()
    expect(container.querySelectorAll('.about-band .reveal, .about-band .rise-in, .about-statement.reveal, .about-statement.rise-in, .about-statement .rise-in')).toHaveLength(0)
    expect(container.querySelectorAll('.about-history .rise-in').length).toBeGreaterThan(0) // 양성 대조: 이력에는 걸려 있다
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

  it('writes every period, name and description as the approved table', () => {
    const { container } = draw()
    const rows = [...container.querySelectorAll('.history-row')].map((r) => {
      const desc = r.querySelector('.history-desc')
      // 「작업 →」 링크는 설명 글자가 아니다 — 떼고 견준다(링크는 아래 시험이 본다)
      const copy = desc?.cloneNode(true) as HTMLElement | undefined
      copy?.querySelectorAll('.history-more').forEach((m) => m.remove())
      return [r.querySelector('.history-when')!.textContent, r.querySelector('.history-name')!.textContent, copy ? copy.textContent!.trim() : null]
    })
    expect(rows).toEqual(ROWS)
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

  // 스크롤 등장: 제목은 가림(.reveal), 줄은 글자만 떠오른다(.rise-in) — 그래프 조각은 등장 클래스 밖이라 줄 사이의 선이 끊기지 않는다
  it('reveals the title by its clip and lifts only the words of each row, never the rail', () => {
    const { container } = draw()
    const title = container.querySelector('#about-history-title')!
    expect(title.tagName).toBe('H2')
    // 이력은 첫 화면에 걸린다 — 서버 HTML은 제목 · 줄 · 글자 모두 열린 채(is-in)로 내고, 마운트 뒤 아직 안 본 것만 닫는다(RevealGroup)
    expect([...title.classList]).toEqual(['about-label', 'reveal', 'is-in'])
    expect(container.querySelectorAll('.about-history .rise-in:not(.is-in), .about-history .reveal:not(.is-in)')).toHaveLength(0)
    expect(container.querySelector('.about-history')!.getAttribute('aria-labelledby')).toBe('about-history-title')
    const rows = [...container.querySelectorAll('.history-row')]
    expect(rows).toHaveLength(14)
    rows.forEach((row, i) => {
      const parts = [...row.querySelectorAll('.rise-in')].map((el) => el.classList[0])
      const want = [i < 6 ? 'history-kind' : null, 'history-when', 'history-name__text', ROWS[i][2] === null ? null : 'history-desc'].filter(Boolean)
      expect(parts, NAMES[i]).toEqual(want)
      expect(row.classList.contains('rise-in')).toBe(false)
      expect(row.querySelector('.history-rail')!.closest('.rise-in')).toBeNull()
      expect(row.querySelector('.history-rail .rise-in')).toBeNull()
      expect(row.querySelector('.history-name__text')!.textContent).toBe(NAMES[i])
    })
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
  // 메일 값은 환경값에서 읽는다 — 값이 있으면 메일 링크 하나(단추 없음), 없으면 없다
  it('draws the mail word once when the mail value is set', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', MAIL)
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    const { container } = render(AboutPage())
    expect(container.querySelectorAll('a[href^="mailto:"]')).toHaveLength(1)
    expect(container.querySelectorAll('button')).toHaveLength(0)
  })
  it('draws no mail word when the mail value is empty', () => {
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', '')
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    const { container } = render(AboutPage())
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull()
    expect(screen.queryByRole('link', { name: '이메일' })).toBeNull()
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
