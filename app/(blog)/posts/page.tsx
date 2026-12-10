import { type Metadata } from 'next'
import { getAllPosts } from '@/lib/posts'
import { POSTS_PER_PAGE } from '@/lib/constants'
import { Container } from '@/components/layout/Container'
import { PostList } from '@/components/post/PostList'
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

  return (
    <Container className="py-12">
      {/* 헤더 */}
      <div className="mb-8">
        <h1 className="mb-4 text-4xl font-bold text-balance text-foreground">글</h1>
        {/* 글이 없으면 개수 줄을 그리지 않는다 — 아래 빈 상태 문장이 같은 말을 한다 */}
        {allPosts.length > 0 && (
          <p className="text-lg text-muted-foreground">
            글 {allPosts.length}편
          </p>
        )}
      </div>

      {/* 쪽 나눔이 포함된 글 목록 */}
      {/* 대기 자리는 정적 HTML에 그대로 남는다 — 스크립트가 꺼진 기기도 첫 쪽 글 카드를 본다.
          하이드레이션 뒤에는 클라이언트가 주소의 쪽(?page=N)으로 다시 그린다. 첫 쪽이면 카드 격자는 같고
          쪽 번호와 「N편 중」 줄이 아래에 붙으며, 다른 쪽이면 카드가 바뀐다. 첫 쪽 크기는 쪽 나눔과 같은 값을 쓴다. */}
      <Suspense
        fallback={
          <PostList
            posts={allPosts.slice(0, POSTS_PER_PAGE)}
            emptyMessage="아직 올린 글이 없습니다"
          />
        }
      >
        <PostListWithPagination allPosts={allPosts} postsPerPage={POSTS_PER_PAGE} />
      </Suspense>
    </Container>
  )
}
