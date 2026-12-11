/**
 * 서비스가 0건일 때의 화면 — 띠 없이 제목(h1) · 「준비하고 있습니다」 한 문장 · 문의 한 줄이 글로만 선다.
 * 단추도 채널 링크도 없다(아직 일을 받지 않는다). 첫 화면 안이라 스크롤 등장을 걸지 않는다(숨김이 하이드레이션까지 글자를 잘라 둔다).
 */
export function ServicesPending({ title, pendingLead, contactLine }: { title: string; pendingLead: string; contactLine: string }) {
  return (
    <div className="page-clear">
      <section className="services-pending">
        <div className="site-wrap">
          <h1>{title}</h1>
          <p className="services-pending__lead">{pendingLead}</p>
          <p className="services-pending__contact">{contactLine}</p>
        </div>
      </section>
    </div>
  )
}
