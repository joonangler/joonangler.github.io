import { Reveal } from '@/components/site/Reveal'
import { isTallShot, type WorkShot } from '@/lib/work'

/**
 * 화면 캡처. 첫 화면 밖이라 lazy, 실제 크기를 달아 자리가 먼저 잡히게 한다(정적 export라 next/image는 쓰지 않는다).
 * 세로로 긴 캡처(휴대폰)는 `.work-shot--tall`이라 폭을 줄여 그린다. 캡션은 두지 않는다 — 대체 글이 내용을 말한다.
 */
export function WorkShots({ shots }: { shots: WorkShot[] }) {
  return (
    <div className="work-shots">
      {shots.map((s) => (
        <Reveal key={s.src} kind="rise">
          <figure className={isTallShot(s) ? 'work-shot work-shot--tall' : 'work-shot'}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 정적 export, 지연 로딩과 크기를 직접 단다 */}
            <img src={s.src} alt={s.alt} width={s.width} height={s.height} loading="lazy" decoding="async" />
          </figure>
        </Reveal>
      ))}
    </div>
  )
}
