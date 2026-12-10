import { Metadata } from 'next'
import { getPageMetadata } from '@/lib/seo'
import { getAllPosts } from '@/lib/posts'
import { getChannels } from '@/lib/channels'
import { aboutRoles } from '@/lib/about'
import { ABOUT_PAGE } from '@/content/site'
import { PageBand } from '@/components/site/PageBand'
import { AboutSections } from '@/components/about/AboutSections'

/** 머리 문장은 끝이 열린 구절이라 검색 결과에서 쪽을 말하지 못한다 — 본문 첫 문장을 설명으로 쓴다. */
export function generateMetadata(): Metadata {
  return getPageMetadata({ title: ABOUT_PAGE.title, description: ABOUT_PAGE.intro[0], path: '/about/' })
}

/**
 * 소개(설계 §9): 낮은 띠(「소개」·머리 문장) → AboutSections.
 * 「기록」 문단은 빌드 때의 공개 글 수로 가른다 — 홈의 「기록」과 같은 getAllPosts(운영 빌드는 초안을 세지 않는다).
 */
export default async function AboutPage() {
  const posts = await getAllPosts()
  return (
    <>
      <PageBand title={ABOUT_PAGE.title} lead={ABOUT_PAGE.lead} />
      <AboutSections roles={aboutRoles(posts.length)} channels={getChannels()} />
    </>
  )
}
