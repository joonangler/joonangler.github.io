import { type Metadata } from 'next'
import { getAllPosts } from '@/lib/posts'
import { POSTS_PER_PAGE } from '@/lib/constants'
import { PostList, EMPTY_POSTS_MESSAGE } from '@/components/post/PostList'
import { BlogHead } from '@/components/blog/BlogHead'
import { PostListWithPagination } from '@/components/post/PostListWithPagination'
import { Suspense } from 'react'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://yourblog.com'

export const metadata: Metadata = {
  title: '글',
  description: '블로그의 모든 글',
  alternates: {
    canonical: `${siteUrl}/posts`,
  },
  openGraph: {
    title: '글',
    description: '블로그의 모든 글',
    url: `${siteUrl}/posts`,
  },
}

export default async function PostsPage() {
  const allPosts = await getAllPosts()

  // 글이 없는 화면은 공개 때 실제로 보이는 화면이다 — 서비스 「준비 중」 화면처럼 제목과 한 문장만 선다(개수 줄 · 쪽 나눔 없음)
  if (allPosts.length === 0) {
    return (
      <div className="site-wrap py-12">
        <BlogHead title="글" lead={EMPTY_POSTS_MESSAGE} />
      </div>
    )
  }

  return (
    <div className="site-wrap py-12">
      <BlogHead className="mb-8" title="글" lead={`글 ${allPosts.length}편`} />

      {/* 쪽 나눔이 포함된 글 목록 */}
      {/* 대기 자리는 정적 HTML에 그대로 남는다 — 스크립트가 꺼진 기기도 첫 쪽 글 카드를 본다.
          하이드레이션 뒤에는 클라이언트가 주소의 쪽(?page=N)으로 다시 그린다. 첫 쪽이면 카드 격자는 같고
          쪽 번호와 「N편 중」 줄이 아래에 붙으며, 다른 쪽이면 카드가 바뀐다. 첫 쪽 크기는 쪽 나눔과 같은 값을 쓴다. */}
      <Suspense
        fallback={
          <PostList posts={allPosts.slice(0, POSTS_PER_PAGE)} />
        }
      >
        <PostListWithPagination allPosts={allPosts} postsPerPage={POSTS_PER_PAGE} />
      </Suspense>
    </div>
  )
}
