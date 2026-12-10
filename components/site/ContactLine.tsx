import Link from 'next/link'
import type { ReactNode } from 'react'
import { Reveal } from '@/components/site/Reveal'
import { getChannels } from '@/lib/channels'

/**
 * 문의로 가는 한 줄 — 한 문장 제목, 「문의하기」 단추, 채널 링크. 서비스 목록과 서비스별 페이지가 쓴다.
 * reveal={false}면 스크롤 등장을 걸지 않는다 — 첫 화면 안에 드는 쪽용(서비스가 없는 「준비 중」 목록: 숨김이 하이드레이션까지
 * 제목을 자르고 단추 줄을 투명하게 둔다). 기본은 켬(카드 아래 등 첫 화면 밖).
 */
export function ContactLine({ text, reveal = true }: { text: string; reveal?: boolean }) {
  const channels = getChannels()
  const row: ReactNode = (
    <div className="contact-line__row">
      <Link href="/contact/" className="btn btn-primary">
        문의하기
      </Link>
      {channels.length > 0 && (
        <ul role="list" className="contact-line__channels">
          {channels.map((c) => (
            <li key={c.id}>
              <a href={c.href} target="_blank" rel="noopener noreferrer">
                {c.name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
  return (
    <section className="home-block contact-line">
      <div className="site-wrap">
        {reveal ? (
          <Reveal kind="title" as="h2">
            {text}
          </Reveal>
        ) : (
          <h2>{text}</h2>
        )}
        {reveal ? (
          <Reveal kind="rise" index={1}>
            {row}
          </Reveal>
        ) : (
          row
        )}
      </div>
    </section>
  )
}
