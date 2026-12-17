import { AboutHistory } from '@/components/about/AboutHistory'
import { ABOUT_PAGE } from '@/content/site'
import type { Channel } from '@/lib/channels'

/** 문장의 앞 낱말 몇 개를 한 덩어리로 묶는다 — 「그리고 기술과」가 줄 끝에서 갈리지 않게(시안). 글자는 그대로다. */
function NoWrapLead({ text, words }: { text: string; words: number }) {
  const parts = text.split(' ')
  return (
    <>
      <span className="about-statement__lead">{parts.slice(0, words).join(' ')}</span> {parts.slice(words).join(' ')}
    </>
  )
}

/**
 * 소개의 구역 셋: 프로필 띠(사진 · 이름 · 간단 소개 · 이메일 · 채널) → 문장 → 이력. 구역 사이에 가름선은 없다.
 * 등장 효과는 홈과 같은 두 장치다. 프로필 띠와 문장은 쪽이 열릴 때 CSS 애니메이션으로 떠오르고(하이드레이션을 기다리지 않는다,
 * globals.css 「소개」), 이력은 스크롤 등장이다(AboutHistory). 숨김은 어느 쪽이든 html.js 아래에서만 걸린다.
 * 이름은 제목이 아니다 — 쪽의 h1은 화면에서 숨긴 「소개」다.
 * 「이메일」은 메일 값이 있을 때만 메일 링크 하나로 둔다 — 누르면 메일 작성이 열리고, 주소 글자는 화면에 내지 않는다.
 * 채널은 목록이 내는 것을 모두 낱말 링크로 그 옆에 둔다.
 * 사진은 정적 export라 next/image의 이점이 없어 img를 직접 단다(작업 카드와 같다). 첫 화면 안이라 미루지 않는다.
 */
export function AboutSections({ channels, email }: { channels: Channel[]; email: string }) {
  const { name, bio, photo, statement, historyTitle, history } = ABOUT_PAGE
  return (
    <div className="about site-wrap">
      <div className="about-band">
        <div className="about-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} decoding="async" />
        </div>
        <p className="about-name">{name}</p>
        <p className="about-bio">{bio}</p>
        {(email || channels.length > 0) && (
          <div className="about-links">
            {email && (
              <a className="about-link" href={`mailto:${email}`}>
                이메일
              </a>
            )}
            {channels.map((c) => (
              <a key={c.id} className="about-link" href={c.href} target="_blank" rel="noopener noreferrer">
                {c.name}
              </a>
            ))}
          </div>
        )}
      </div>
      <p className="about-statement">
        {statement[0]} <NoWrapLead text={statement[1]} words={2} />
      </p>
      <AboutHistory title={historyTitle} entries={history} />
    </div>
  )
}
