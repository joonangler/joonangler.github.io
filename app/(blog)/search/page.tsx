import { type Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { getAllPosts } from '@/lib/posts'
import { Container } from '@/components/layout/Container'
import { SearchInterface } from '@/components/search/SearchInterface'
import { SEARCH_PAGE } from '@/content/site'

/**
 * Metadata for the search page
 * Note: robots.index is false to prevent indexing of search results
 */
export const metadata: Metadata = {
  title: '검색',
  description: '블로그 글을 검색합니다. 제목, 설명, 태그, 시리즈에서 검색할 수 있습니다.',
  openGraph: {
    title: '검색',
    description: '블로그 글 검색',
  },
  robots: {
    index: false, // Don't index search results pages
    follow: true,
  },
}

/**
 * Search page component
 *
 * Server Component that:
 * 1. Fetches all posts on the server
 * 2. Passes data to client-side SearchInterface
 *
 * The actual search is performed client-side for instant results
 * Note: initialQuery is read from URL on client side for static export compatibility
 */
export default async function SearchPage() {
  // Fetch all posts on the server (cached by React)
  const posts = await getAllPosts()

  return (
    <Container className="py-12">
      <Suspense fallback={<SearchFallback />}>
        <SearchInterface posts={posts} />
      </Suspense>
    </Container>
  )
}

/**
 * Loading fallback for search interface
 * 「로딩 중...」과 뼈대는 문서 뿌리에 js 클래스가 있을 때만 보이고, 안내(다른 길)는 그 반대일 때 보인다.
 * js 클래스가 없는 경우는 둘이다: 스크립트가 꺼진 기기, 그리고 스크립트가 있는데 받지 못해
 * 안전 장치(lib/js-guard.ts)가 클래스를 뗀 기기. noscript는 앞의 경우만 덮으므로 쓰지 않는다.
 */
function SearchFallback() {
  return (
    <div className="min-h-[60vh]">
      <div className="mb-8 text-center">
        <h1 className="mb-4 text-4xl font-bold text-balance">검색</h1>
        <p className="hidden text-muted-foreground [.js_&]:block">로딩 중...</p>
        <div className="[.js_&]:hidden">
          <p className="text-muted-foreground">{SEARCH_PAGE.scriptHelp.text}</p>
          <p className="mt-4 flex justify-center gap-6 text-foreground">
            <Link href="/tags/" className="underline decoration-ink-3 underline-offset-4">태그</Link>
            <Link href="/series/" className="underline decoration-ink-3 underline-offset-4">시리즈</Link>
          </p>
        </div>
      </div>
      <div className="mx-auto mb-8 hidden max-w-2xl [.js_&]:block">
        <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  )
}
