import { ABOUT_PAGE, type AboutRole } from '@/content/site'

/**
 * 소개 「하는 일」 셋. 둘째 「일을 맡습니다」는 서비스 수로, 셋째 「기록」은 공개 글 수로 가른다 —
 * 서비스가 없는 동안 「맡습니다」, 글이 없는 동안 「기록합니다」라고 쓰지 않는다.
 * 세는 일은 쪽이 한다(홈의 「맡는 일」·「기록」과 같은 getAllServices·getAllPosts).
 */
export function aboutRoles(publishedPosts: number, services: number): AboutRole[] {
  const { make, take, takeUpcoming, record, recordUpcoming } = ABOUT_PAGE.roles
  return [make, services > 0 ? take : takeUpcoming, publishedPosts > 0 ? record : recordUpcoming]
}
