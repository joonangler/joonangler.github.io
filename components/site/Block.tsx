import type { ReactNode } from 'react'
import { Reveal } from '@/components/site/Reveal'

/** 첫 화면 아래 구역 하나 — 제목(h2, 열리는 가림)과 본문. 서비스별 페이지와 작업 사례가 함께 쓴다. */
export function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="home-block">
      <div className="site-wrap">
        <Reveal kind="title" as="h2">
          {title}
        </Reveal>
        <div className="service-block__body">{children}</div>
      </div>
    </section>
  )
}
