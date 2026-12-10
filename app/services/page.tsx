import { Metadata } from 'next'
import { getPageMetadata } from '@/lib/seo'
import { SERVICES_PAGE } from '@/content/site'
import { getAllServices, servicesPending } from '@/lib/services'
import { PageBand } from '@/components/site/PageBand'
import { ServicesList } from '@/components/services/ServicesList'
import { ContactLine } from '@/components/site/ContactLine'

/** 띠의 한 문장은 메타 설명이기도 하다 — 서비스가 없으면 「준비 중」 문장, 있으면 목록 머리 문장. 판정은 한 곳(servicesPending). */
const leadText = () => (servicesPending() ? SERVICES_PAGE.pendingLead.text : SERVICES_PAGE.intro.text)

export function generateMetadata(): Metadata {
  return getPageMetadata({
    title: SERVICES_PAGE.title,
    description: leadText(),
    path: '/services/',
  })
}

/**
 * 서비스 목록(설계 §6): 낮은 띠 → 서비스가 있으면 ServicesList(카드 → 일하는 방식 → 하지 않는 일 → 문의 한 줄),
 * 없으면 「준비 중」 문장의 띠와 문의 한 줄만.
 */
export default function ServicesPage() {
  const pending = servicesPending()
  return (
    <>
      <PageBand title={SERVICES_PAGE.title} lead={leadText()} />
      {pending ? (
        <div className="home-sections">
          <ContactLine text={SERVICES_PAGE.contactLine.text} />
        </div>
      ) : (
        <ServicesList services={getAllServices()} copy={SERVICES_PAGE} />
      )}
    </>
  )
}
