import type { ReactNode } from 'react'
import { Reveal } from '@/components/site/Reveal'

/**
 * 첫 화면 아래 구역 하나 — 제목(h2, 열리는 가림)과 본문. 서비스별 페이지와 작업 사례가 함께 쓴다.
 * reveal={false}면 제목에 스크롤 등장을 걸지 않는다 — 첫 화면 안에 드는 구역용(숨김이 하이드레이션까지 제목만 잘라 둔다).
 */
export function Block({ title, children, reveal = true }: { title: string; children: ReactNode; reveal?: boolean }) {
  return (
    <section className="home-block">
      <div className="site-wrap">
        {reveal ? (
          <Reveal kind="title" as="h2">
            {title}
          </Reveal>
        ) : (
          <h2>{title}</h2>
        )}
        <div className="service-block__body">{children}</div>
      </div>
    </section>
  )
}
