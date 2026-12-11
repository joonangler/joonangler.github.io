import { PostCard } from './PostCard'
import { EmptyState } from '../ui/EmptyState'
import type { Post } from '@/types/post'

interface PostListProps {
  posts: Post[]
  emptyMessage?: string
}

/** 글이 하나도 없을 때의 문장 — 글 목록 화면의 빈 화면과 쪽 나눔이 범위를 넘을 때가 같은 문장을 쓴다 */
export const EMPTY_POSTS_MESSAGE = '아직 올린 글이 없습니다'

/**
 * Post list component for displaying posts in a grid
 *
 * @example
 * <PostList posts={posts} />
 */
export function PostList({
  posts,
  emptyMessage = EMPTY_POSTS_MESSAGE,
}: PostListProps) {
  if (posts.length === 0) {
    return <EmptyState message={emptyMessage} />
  }

  return (
    <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
      {posts.map((post) => (
        <PostCard key={post.slug} post={post} />
      ))}
    </div>
  )
}
