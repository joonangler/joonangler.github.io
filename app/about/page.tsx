import { Metadata } from 'next'
import { getPageMetadata } from '@/lib/seo'
import { getAllPosts } from '@/lib/posts'
import { getChannels } from '@/lib/channels'
import { getContactEmail } from '@/lib/constants'
import { aboutRoles } from '@/lib/about'
import { ABOUT_PAGE } from '@/content/site'
import { AboutSections } from '@/components/about/AboutSections'

/** 본문 첫 문장을 설명으로 쓴다. */
export function generateMetadata(): Metadata {
  return getPageMetadata({ title: ABOUT_PAGE.title, description: ABOUT_PAGE.intro[0], path: '/about/' })
}

/**
 * 소개(설계 §9): 띠 없이 화면에서 숨긴 제목(h1) → AboutSections.
 * 「기록」 문단은 공개 글 수로 가른다 — 홈과 같은 getAllPosts(운영 빌드는 초안을 세지 않는다).
 * 메일 값은 여기서 읽는다. 운영 빌드에서 값이 없으면 getContactEmail이 빌드를 멈춘다(주소 없는 소개가 나가지 않게). 개발에서 비어 있으면 메일 줄을 그리지 않는다.
 */
export default async function AboutPage() {
  const posts = await getAllPosts()
  return (
    <div className="page-clear">
      <h1 className="sr-only">{ABOUT_PAGE.title}</h1>
      <AboutSections roles={aboutRoles(posts.length)} channels={getChannels()} email={getContactEmail()} />
    </div>
  )
}
