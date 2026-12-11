import fs from 'fs'
import os from 'os'
import path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import AboutPage, { generateMetadata } from '@/app/about/page'
import { AboutSections } from '@/components/about/AboutSections'
import { aboutRoles } from '@/lib/about'
import { ABOUT_PAGE } from '@/content/site'
import type { Channel } from '@/lib/channels'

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

const gh: Channel = { id: 'github', name: 'GitHub', href: 'https://github.com/example', note: '이 홈페이지와 공개한 코드가 있습니다.' }

describe('AboutSections', () => {
  it('draws the intro and the four sections in order', () => {
    render(<AboutSections roles={aboutRoles(1)} channels={[gh]} />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['하는 일', 'AI를 쓰는 방식', '다루는 기술', '채널'])
    expect(screen.getByText(ABOUT_PAGE.intro[0])).toBeTruthy()
    expect(screen.getByText(ABOUT_PAGE.intro[1])).toBeTruthy()
    expect(screen.getByText(ABOUT_PAGE.ai)).toBeTruthy()
  })
  it('keeps each role one sentence run: bold lead, then the body', () => {
    const { container } = render(<AboutSections roles={aboutRoles(1)} channels={[gh]} />)
    const items = [...container.querySelectorAll('.about-roles > li')]
    expect(items.map((li) => li.textContent)).toEqual([
      '만들어 운영합니다. 생각한 것을 서비스로 만들어 내놓고, 내놓은 뒤에도 직접 운영합니다. 지금 운영 중인 것은 수온 지도 서비스 온도비치입니다.',
      '일을 맡습니다. 홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.',
      '기록합니다. 만들고 운영하며 겪은 것을 글로 남깁니다. 잘된 것과 안 된 것을 함께 적습니다.',
    ])
    expect(items.map((li) => li.querySelector('strong')?.textContent)).toEqual(['만들어 운영합니다.', '일을 맡습니다.', '기록합니다.'])
  })
  it('lists the stack and the channel line as written', () => {
    const { container } = render(<AboutSections roles={aboutRoles(1)} channels={[gh]} />)
    expect([...container.querySelectorAll('.work-stack li')].map((li) => li.textContent).join(', ')).toBe(
      'Next.js, React, TypeScript, Tailwind CSS, MapLibre, PostgreSQL(PostGIS)',
    )
    expect([...container.querySelectorAll('.about-channels > li')].map((li) => li.textContent)).toEqual([
      'GitHub — 이 홈페이지와 공개한 코드가 있습니다.',
    ])
    const a = screen.getByRole('link', { name: 'GitHub' })
    expect([a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('rel')]).toEqual([
      'https://github.com/example',
      '_blank',
      'noopener noreferrer',
    ])
  })
  it('has no channel section without channels', () => {
    render(<AboutSections roles={aboutRoles(1)} channels={[]} />)
    expect(screen.queryByRole('heading', { name: '채널' })).toBeNull()
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3) // 다른 구역은 남는다 — 0개로 통과하지 않게
  })
  it('does not scroll-reveal the first-screen section, and does the rest', () => {
    render(<AboutSections roles={aboutRoles(1)} channels={[gh]} />)
    const t = screen.getAllByRole('heading', { level: 2 })
    expect(t.map((h) => h.classList.contains('reveal'))).toEqual([false, true, true, true])
  })
})

describe('about page', () => {
  // lib/mdx가 글 폴더를 모듈이 읽힐 때 정하므로, 환경값을 바꾼 뒤 모듈을 새로 읽는다
  it.each([
    ['an empty posts folder', () => emptyDir('no-posts-')],
    ['a folder with only a draft', () => path.join(__dirname, '../fixtures/posts-draft-only')],
  ])('writes the upcoming record line for %s', async (_, dir) => {
    vi.stubEnv('POSTS_DIR', dir())
    vi.resetModules()
    const { default: Page } = await import('@/app/about/page')
    render(await Page())
    expect(screen.getByText('기록하려 합니다.')).toBeTruthy()
    expect(screen.queryByText('기록합니다.')).toBeNull()
  })
  it('writes 기록합니다 with published posts', async () => {
    render(await AboutPage()) // 기본 POSTS_DIR = fixtures/posts
    expect(screen.getByText('기록합니다.')).toBeTruthy()
    expect(screen.queryByText('기록하려 합니다.')).toBeNull()
  })
  // 서비스가 있든 없든 같은 한 문장이다 — 서비스 수로 가르던 판은 없다
  it.each([
    ['a build with no service', () => emptyDir('no-services-')],
    ['the fixture services', () => path.join(__dirname, '../fixtures/services')],
  ])('writes the one take sentence on %s', async (_, dir) => {
    vi.stubEnv('SERVICES_DIR', dir())
    const { container } = render(await AboutPage())
    const take = [...container.querySelectorAll('.about-roles > li')][1]
    expect(take.textContent).toBe('일을 맡습니다. 홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.')
  })
  // 띠를 없앴다 — 제목은 화면에서 숨긴 h1로 남아 제목 구조를 지키고, 띠의 한 문장은 화면에서 빠진다
  it('keeps the title as the one hidden h1 and draws no band', async () => {
    const { container } = render(await AboutPage())
    const h1 = screen.getAllByRole('heading', { level: 1 })
    expect(h1.map((h) => h.textContent)).toEqual(['소개'])
    expect(h1[0].classList.contains('sr-only')).toBe(true)
    expect(container.querySelector('.page-band')).toBeNull()
    expect(container.querySelector('canvas')).toBeNull()
    expect(screen.queryByText('혼자서, AI와 함께, 어디까지')).toBeNull()
  })
  it('describes the page with the first intro sentence', () => {
    expect(generateMetadata().description).toBe('Joonangler는 웹과 앱을 만들어 내놓고 운영하는 한 사람의 이름입니다.')
  })
})
