import { ABOUT_PAGE, type AboutRole } from '@/content/site'

/**
 * 소개 「하는 일」 셋. 셋째 「기록」만 공개 글 수로 가른다 — 글이 없는 동안 「기록합니다」라고 쓰지 않는다.
 * 「일을 맡습니다」는 서비스가 있든 없든 한 문장이다. 세는 일은 쪽이 한다(홈의 「기록」과 같은 getAllPosts).
 */
export function aboutRoles(publishedPosts: number): AboutRole[] {
  const { make, take, record, recordUpcoming } = ABOUT_PAGE.roles
  return [make, take, publishedPosts > 0 ? record : recordUpcoming]
}
