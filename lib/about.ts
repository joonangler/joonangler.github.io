import { ABOUT_PAGE, type AboutRole } from '@/content/site'

/**
 * 소개 「하는 일」 셋. 셋째 「기록」은 공개 글 수로 가른다 — 글이 없는 동안 「기록합니다」라고 쓰지 않는다.
 * 글을 세는 일은 쪽이 한다(홈의 「기록」과 같은 getAllPosts).
 */
export function aboutRoles(publishedPosts: number): AboutRole[] {
  const { make, take, record, recordUpcoming } = ABOUT_PAGE.roles
  return [make, take, publishedPosts > 0 ? record : recordUpcoming]
}
