import { Block } from '@/components/site/Block'
import { WorkStack } from '@/components/work/WorkStack'
import { ABOUT_PAGE, type AboutRole } from '@/content/site'
import type { Channel } from '@/lib/channels'

/**
 * 소개의 띠 아래(설계 §9): 소개 문단 둘(제목 없음) → 하는 일 → AI를 쓰는 방식 → 다루는 기술 → 채널(있을 때만).
 * 소개 문단과 「하는 일」은 첫 화면 안이라 스크롤 등장을 걸지 않는다 — 숨김이 하이드레이션까지 글자를 잘라 둔다.
 */
export function AboutSections({ roles, channels }: { roles: AboutRole[]; channels: Channel[] }) {
  return (
    <div className="home-sections">
      <div className="about-intro">
        <div className="site-wrap">
          {ABOUT_PAGE.intro.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>
      <Block title="하는 일" reveal={false}>
        <ul role="list" className="about-roles">
          {roles.map((r) => (
            <li key={r.lead}>
              <strong>{r.lead}</strong> {r.body.text}
            </li>
          ))}
        </ul>
      </Block>
      <Block title="AI를 쓰는 방식">
        <p className="work-text">{ABOUT_PAGE.ai}</p>
      </Block>
      <Block title="다루는 기술">
        <WorkStack items={ABOUT_PAGE.stack} />
      </Block>
      {channels.length > 0 && (
        <Block title="채널">
          <ul role="list" className="about-channels">
            {channels.map((c) => (
              <li key={c.id}>
                <a href={c.href} target="_blank" rel="noopener noreferrer">
                  {c.name}
                </a>{' '}
                — {c.note}
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  )
}
