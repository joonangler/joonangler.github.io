import fs from 'fs'
import os from 'os'
import path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import Home from '@/app/page'

// 첫 화면은 캔버스를 쓰므로 여기서는 자리만. 이 시험이 보는 것은 아래 구역이다.
vi.mock('@/components/home/HomeHero', () => ({ HomeHero: () => <h1>hero</h1> }))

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

describe('home page sections', () => {
  it('has no 기록 section while no post is published', async () => {
    // lib/mdx가 글 폴더를 모듈이 읽힐 때 정하므로, 환경값을 바꾼 뒤 모듈을 새로 읽는다
    vi.stubEnv('POSTS_DIR', emptyDir('no-posts-'))
    vi.resetModules()
    const { default: EmptyHome } = await import('@/app/page')
    render(await EmptyHome())
    expect(screen.queryByRole('heading', { name: '기록' })).toBeNull()
    expect(screen.queryByText('글 전체 보기')).toBeNull()
  })

  // 서비스 구역이 없다 — 구역 머리 · 서비스 쪽으로 가는 링크 · 서비스 카드 어느 것도 홈에 없다
  it('has no 맡는 일 section and no link to the removed screens', async () => {
    const { container } = render(await Home())
    expect(screen.queryByRole('heading', { name: '맡는 일' })).toBeNull()
    expect(screen.queryByText('서비스 전체 보기')).toBeNull()
    expect(container.querySelector('a[href^="/services"], a[href^="/contact"]')).toBeNull()
    expect(screen.getByRole('heading', { name: '직접 만들어 운영하는 것' })).toBeTruthy() // 다른 구역은 남는다 — 비어서 통과하지 않게
  })

  it('draws 기록 once posts exist', async () => {
    render(await Home())
    expect(screen.getByRole('heading', { name: '기록' })).toBeTruthy()
  })

  it('draws only what the content has: work cards, no placeholders', async () => {
    render(await Home())
    // fixtures: 작업 둘 → 카드도 둘. 이 홈페이지 같은 자리 카드는 없다
    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(names).toEqual(expect.arrayContaining(['첫째 작업']))
    expect(names).not.toContain('알파 서비스')
    expect(screen.queryByText('이 홈페이지')).toBeNull()
    expect(screen.queryByText('확정되면 채웁니다')).toBeNull()
  })
})
