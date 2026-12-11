import { Metadata } from 'next'
import { getPageMetadata } from '@/lib/seo'
import { WORK_PAGE } from '@/content/site'
import { SITE_CONFIG } from '@/lib/constants'
import { getAllWork, workKindLabel } from '@/lib/work'
import { WorkCard } from '@/components/site/Card'

export function generateMetadata(): Metadata {
  return getPageMetadata({
    title: WORK_PAGE.title,
    description: SITE_CONFIG.description,
    path: '/work/',
  })
}

/**
 * 작업 목록(설계 §7): 띠 없이 화면에서 숨긴 제목(h1) → 작업 카드 격자. 작업이 하나면 넓은 카드 한 장, 둘 이상이면 홈과 같은 폭 · 같은 높이의 카드이고, 자리만 잡은 카드는 내지 않는다.
 * 카드가 첫 화면 안이다 — 스크롤 등장을 걸지 않고 캡처를 바로 받는다(숨김이 하이드레이션까지 LCP를 민다).
 */
export default function WorkPage() {
  const works = getAllWork()
  const single = works.length === 1
  return (
    <div className="page-clear">
      <h1 className="sr-only">{WORK_PAGE.title}</h1>
      <div className="home-sections">
        {works.length > 0 && (
          <section className="work-list">
            <div className="site-wrap">
              <h2 className="sr-only">작업 목록</h2>
              <div className={single ? 'works works--single' : 'works works--equal'}>
                {works.map((w) => (
                  <WorkCard key={w.slug} work={w} href={`/work/${w.slug}/`} label={workKindLabel(w.kind)} wide={single} eager />
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
