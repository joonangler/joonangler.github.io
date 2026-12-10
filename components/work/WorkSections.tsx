import type { ReactNode } from 'react'
import { Block } from '@/components/site/Block'
import { WorkShots } from '@/components/work/WorkShots'
import { WorkStack } from '@/components/work/WorkStack'
import { workHost, type Work } from '@/lib/work'

/**
 * 작업 사례의 띠 아래 구역 여섯(설계 §7): 무엇 → 왜 → 맡은 범위 → 화면 → 쓴 기술 → 주소(url이 있을 때만).
 * body는 쪽 파일이 서버에서 렌더한 「무엇」(MDX 본문)이다.
 */
export function WorkSections({ work, body }: { work: Work; body: ReactNode }) {
  return (
    <div className="home-sections">
      {/* 낮은 띠 바로 아래라 첫 화면 안이다 — 제목에 스크롤 등장을 걸지 않는다 */}
      <Block title="무엇" reveal={false}>
        {body}
      </Block>
      <Block title="왜">
        <p className="work-text">{work.why}</p>
      </Block>
      <Block title="맡은 범위">
        <p className="work-text">{work.role}</p>
      </Block>
      <Block title="화면">
        <WorkShots shots={work.shots} />
      </Block>
      <Block title="쓴 기술">
        <WorkStack items={work.stack} />
      </Block>
      {work.url && (
        <Block title="주소">
          <p>
            <a href={work.url} className="work-link">
              {workHost(work.url)}
            </a>
          </p>
        </Block>
      )}
    </div>
  )
}
