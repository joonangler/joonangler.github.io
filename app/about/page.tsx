import { Metadata } from 'next'
import { getPageMetadata } from '@/lib/seo'
import { getChannels } from '@/lib/channels'
import { getContactEmail } from '@/lib/constants'
import { ABOUT_PAGE } from '@/content/site'
import { AboutSections } from '@/components/about/AboutSections'

/** 문장의 첫 문장을 설명으로 쓴다. */
export function generateMetadata(): Metadata {
  return getPageMetadata({ title: ABOUT_PAGE.title, description: ABOUT_PAGE.statement[0], path: '/about/' })
}

/**
 * 소개: 띠 없이 화면에서 숨긴 제목(h1) → AboutSections(프로필 띠 · 문장 · 이력).
 * .page-clear는 떠 있는 내비 아래로 내용을 내리는 래퍼다 — 블로그 정렬 시험도 이 화면에서 그 위 여백을 읽는다.
 * 메일 값은 여기서 읽는다. 운영 빌드에서 값이 없으면 getContactEmail이 빌드를 멈춘다(「이메일」 없는 소개가 나가지 않게). 개발에서 비어 있으면 「이메일」을 그리지 않는다.
 */
export default function AboutPage() {
  return (
    <div className="page-clear">
      <h1 className="sr-only">{ABOUT_PAGE.title}</h1>
      <AboutSections channels={getChannels()} email={getContactEmail()} />
    </div>
  )
}
