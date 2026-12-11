import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PostsPage from '@/app/(blog)/posts/page'
import SeriesPage from '@/app/(blog)/series/page'
import TagsPage from '@/app/(blog)/tags/page'
import SearchPage from '@/app/(blog)/search/page'
import { getAllPosts } from '@/lib/posts'
import { getAllSeries } from '@/lib/series'
import { getAllTags, getTagCloud } from '@/lib/tags'

vi.mock('@/lib/posts', () => ({ getAllPosts: vi.fn() }))
vi.mock('@/lib/series', () => ({ getAllSeries: vi.fn(), isSeriesCompleted: vi.fn() }))
vi.mock('@/lib/tags', () => ({ getAllTags: vi.fn(), getTagCloud: vi.fn() }))
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn() }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getAllPosts).mockResolvedValue([])
  vi.mocked(getAllSeries).mockResolvedValue([])
  vi.mocked(getAllTags).mockResolvedValue([])
  vi.mocked(getTagCloud).mockResolvedValue([])
})

const count = (haystack: string, needle: string) => haystack.split(needle).length - 1

// 글이 없는 블로그 화면(공개 때 실제로 보이는 화면). 문장은 지우기 전 화면의 글자 그대로 적는다 — 문안 상수를 읽으면 상수가 틀려도 통과한다.
const EMPTY_SCREENS: { name: string; title: string; sentence: string; render: () => Promise<string> }[] = [
  { name: '글', title: '글', sentence: '아직 올린 글이 없습니다', render: async () => renderToStaticMarkup(await PostsPage()) },
  { name: '시리즈', title: '시리즈', sentence: '아직 시리즈가 없습니다', render: async () => renderToStaticMarkup(await SeriesPage()) },
  { name: '태그', title: '태그', sentence: '아직 태그가 없습니다', render: async () => renderToStaticMarkup(await TagsPage()) },
]

describe.each(EMPTY_SCREENS)('빈 화면 — $name', ({ title, sentence, render }) => {
  it('draws one visible h1 and the old sentence once, as the line under the title', async () => {
    const out = await render()
    expect(count(out, '<h1')).toBe(1)
    expect(out).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`))
    expect(count(out, sentence)).toBe(1)
    expect(out).toMatch(new RegExp(`<p class="blog-head__lead">${sentence}</p>`))
  })

  it('stands on the left with no button, no link and no centered box', async () => {
    const out = await render()
    expect(out).not.toMatch(/<(a|button)\b/)
    expect(out).not.toContain('text-center')
    expect(out).not.toContain('sr-only') // 숨긴 제목이 아니라 보이는 제목이다
  })

  it('has no count line or card grid', async () => {
    const out = await render()
    expect(out).not.toMatch(/0(편|개)/)
    expect(out).not.toContain('grid')
  })
})

describe('빈 화면 — 검색은 글이 없어도 지금 동작', () => {
  it('still draws the search box and the tips', async () => {
    const out = renderToStaticMarkup(await SearchPage())
    expect(out).toContain('placeholder="검색어를 입력하세요..."')
    expect(out).toContain('검색 팁')
    expect(count(out, '<h1')).toBe(1)
  })

  it('left-aligns the title and the line like the other blog screens', async () => {
    const out = renderToStaticMarkup(await SearchPage())
    expect(out).toMatch(/<h1[^>]*>검색<\/h1>/)
    // 제목 묶음과 검색 칸의 감싸개가 가운데 정렬 클래스를 달지 않는다(결과 칸의 「검색어를 입력하세요」 안내는 별개의 상태 화면이다)
    const head = out.match(/<div class="blog-head[^"]*">/)![0]
    expect(head).not.toContain('text-center')
    expect(out).not.toContain('mx-auto')
  })
})
