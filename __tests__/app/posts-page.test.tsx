import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PostsPage from '@/app/(blog)/posts/page'
import { POSTS_PER_PAGE } from '@/lib/constants'
import { getAllPosts } from '@/lib/posts'
import { mockPost } from '../helpers/mockData'
import type { Post } from '@/types/post'

vi.mock('@/lib/posts', () => ({ getAllPosts: vi.fn() }))
// 쪽 나눔 부품은 주소의 ?page를 읽는다 — 서버 렌더에서는 쪽이 없는 주소로 둔다
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))

const posts = (n: number): Post[] =>
  Array.from({ length: n }, (_, i) => ({ ...mockPost, slug: `p-${i + 1}`, title: `글 제목 ${i + 1}` }))

const EMPTY = '아직 올린 글이 없습니다'
const count = (haystack: string, needle: string) => haystack.split(needle).length - 1

async function html(n: number) {
  vi.mocked(getAllPosts).mockResolvedValue(posts(n))
  return renderToStaticMarkup(await PostsPage())
}

// 서버 컴포넌트가 돌려주는 React 요소 나무에서 조건에 맞는 요소를 모은다
function find(node: ReactNode, match: (el: ReactElement) => boolean, out: ReactElement[] = []): ReactElement[] {
  if (Array.isArray(node)) node.forEach((n) => find(n, match, out))
  else if (isValidElement(node)) {
    if (match(node)) out.push(node)
    find((node.props as { children?: ReactNode }).children, match, out)
  }
  return out
}

beforeEach(() => vi.clearAllMocks())

describe('글 목록 화면 — 개수 줄', () => {
  it('shows the post count under the title when there are posts', async () => {
    expect(await html(3)).toContain('글 3편')
  })

  it('draws no count line when there are no posts — the empty state says it once', async () => {
    const out = await html(0)
    expect(out).not.toContain('0편')
    expect(count(out, EMPTY)).toBe(1)
  })
})

describe('글 목록 화면 — 첫 쪽 크기', () => {
  it('cuts the waiting placeholder at the same size the pagination uses', async () => {
    vi.mocked(getAllPosts).mockResolvedValue(posts(POSTS_PER_PAGE + 5))
    const tree = await PostsPage()
    const [suspense] = find(tree, (el) => el.type === Suspense)
    const fallback = (suspense.props as { fallback: ReactElement<{ posts: Post[] }> }).fallback
    const [paged] = find(suspense, (el) => 'postsPerPage' in (el.props as object))
    expect(paged).toBeDefined()
    expect(fallback.props.posts).toHaveLength(POSTS_PER_PAGE)
    expect((paged.props as { postsPerPage: number }).postsPerPage).toBe(POSTS_PER_PAGE)
  })
})
