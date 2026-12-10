import type { Service } from '@/lib/services'
import type { ServicesCopy } from '@/content/site'
import { ServiceCard } from '@/components/site/Card'
import { Reveal } from '@/components/site/Reveal'
import { ContactLine } from '@/components/site/ContactLine'

/**
 * 서비스가 하나 이상일 때의 띠 아래 전부(설계 §6): 서비스 카드(홈의 「맡는 일」과 같은 카드) → 일하는 방식(번호 없음, 원칙이라서)
 * → 하지 않는 일 → 문의 한 줄. 원칙·하지 않는 일이 비어 있으면 그 구역은 그리지 않는다(빈 제목이 나가지 않게).
 */
export function ServicesList({ services, copy }: { services: Service[]; copy: ServicesCopy }) {
  return (
    <div className="home-sections">
      {services.length > 0 && (
        <section className="services-cards">
          <div className="site-wrap">
            <h2 className="sr-only">서비스 목록</h2>
            <div className="svc-grid">
              {/* 띠 바로 아래라 첫 화면 안이다 — 스크롤 등장을 걸지 않는다(하이드레이션 전에는 숨겨져 LCP가 늦어진다) */}
              {services.map((s) => (
                <div key={s.slug} className="services-cards__item">
                  <ServiceCard service={s} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {copy.principles.length > 0 && (
        <section className="home-block">
          <div className="site-wrap">
            <Reveal kind="title" as="h2">
              일하는 방식
            </Reveal>
            <ul role="list" className="principles">
              {copy.principles.map((p, i) => (
                <Reveal key={p.title} kind="rise" index={i + 1} as="li">
                  <h3>{p.title}</h3>
                  <p>{p.body.text}</p>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {copy.notDone.length > 0 && (
        <section className="home-block">
          <div className="site-wrap">
            <Reveal kind="title" as="h2">
              하지 않는 일
            </Reveal>
            <ul role="list" className="not-done">
              {copy.notDone.map((t, i) => (
                <Reveal key={t} kind="rise" index={i + 1} as="li">
                  {t}
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      <ContactLine text={copy.contactLine.text} />
    </div>
  )
}
