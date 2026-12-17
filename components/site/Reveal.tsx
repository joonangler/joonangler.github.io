'use client'

import { useEffect, useRef, type ElementType, type HTMLAttributes, type ReactNode } from 'react'

/** 화면 아래 끝에서 이만큼 올라온 선을 넘어야 등장한다 */
const ROOT_MARGIN = '0px 0px -90px 0px'

/**
 * 키보드 초점이 아직 닫힌 등장 안으로 들어오면 기다리지 않고 곧바로 연다(전환 없이).
 * 링크가 화면 아래 끝 띠(발동선 아래)에 있으면 초점이 가도 브라우저가 스크롤하지 않아 관찰자가 부르지 않는다 —
 * 그대로 두면 초점은 갔는데 링크와 초점 테두리가 투명한 채 남는다. 한 번 연 것은 초점이 떠나도 다시 닫지 않는다.
 */
function openNow(els: HTMLElement[]) {
  for (const el of els) {
    el.style.transition = 'none'
    el.classList.add('is-in')
  }
  void els[0]?.offsetHeight // 열린 상태를 전환 없이 한 번 계산시킨다
  for (const el of els) el.style.removeProperty('transition')
}

interface RevealProps {
  /** title: 아래에서 위로 한 번 열리는 가림(clip-path). rise: 살짝 떠오르며 나타남 */
  kind: 'title' | 'rise'
  /** rise의 차례. 지연은 index × 55ms + 120ms(CSS의 --i) */
  index?: number
  as?: ElementType
  children: ReactNode
}

/**
 * 화면에 들어오면 한 번 `is-in`을 단다(다시 숨기지 않는다).
 * 숨김 상태는 CSS가 `html.js` 아래에서만 걸어서, 스크립트가 꺼지면 처음부터 보인다.
 * 관찰자가 없는 브라우저는 곧바로 보인다. 키보드 초점이 들어오면 화면 자리와 상관없이 곧바로 연다(openNow).
 */
export function Reveal({ kind, index, as: Tag = 'div', children }: RevealProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-in')
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add('is-in')
          io.disconnect()
        }
      },
      { rootMargin: ROOT_MARGIN },
    )
    const onFocus = () => {
      if (!el.classList.contains('is-in')) openNow([el])
      io.disconnect()
    }
    io.observe(el)
    el.addEventListener('focusin', onFocus)
    return () => {
      io.disconnect()
      el.removeEventListener('focusin', onFocus)
    }
  }, [])

  const style = kind === 'rise' && index !== undefined ? ({ '--i': index } as React.CSSProperties) : undefined
  return (
    <Tag ref={ref} className={kind === 'title' ? 'reveal' : 'rise-in'} style={style}>
      {children}
    </Tag>
  )
}

interface RevealGroupProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType
  /** 항목(관찰하는 단위)을 고르는 선택자. 항목 자신과 그 안의 `.rise-in` · `.reveal`이 함께 열린다 */
  item: string
  children: ReactNode
}

const PARTS = '.rise-in, .reveal'
const parts = (el: HTMLElement) => [el, ...el.querySelectorAll<HTMLElement>(PARTS)]

/**
 * 항목이 많은 구역의 스크롤 등장 — 숨김과 떠오름 · 가림은 Reveal과 같은 CSS(`.rise-in` · `.reveal`, html.js 아래)다.
 * - 서버 HTML은 모든 항목이 이미 열린 상태(`is-in`)로 나온다. 하이드레이션 전에는 아무것도 숨지 않는다 —
 *   첫 화면에 걸린 항목이 스크립트가 실릴 때까지 비어 있지 않게.
 * - 마운트할 때 화면 아래로 완전히 벗어난 항목만 닫는다(전환 없이 — 화면 밖이라 보이지 않는다). 조금이라도 화면에 걸린 항목(발동선과
 *   화면 아래 끝 사이의 띠에 걸친 것 포함)과 지나간 항목은 그대로 둔다 — 첫 그리기에서 보인 것이 마운트 때 사라지지 않게.
 * - 관찰자 하나가 닫힌 항목을 모두 본다. 한 번의 알림에 함께 들어온 항목끼리만 떠오름의 차례(--i = 1, 2, …)를 매긴다 —
 *   항목 번호에 비례하지 않아 아래쪽 항목이 스크롤로 들어와도 첫 항목과 같은 지연으로 시작한다. 가림(제목)은 차례를 세지 않는다.
 * - 항목 안에서 등장 클래스를 달지 않은 것(그래프 같은 장식)은 숨지도 움직이지도 않는다.
 * - 키보드 초점이 닫힌 항목 안으로 들어오면 그 항목을 곧바로 연다(openNow — Reveal과 같은 까닭).
 */
export function RevealGroup({ as: Tag = 'div', item, children, ...rest }: RevealGroupProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    const items = [...root.querySelectorAll<HTMLElement>(item)]
    const later = items.filter((el) => el.getBoundingClientRect().top >= window.innerHeight)
    if (!later.length) return

    const closing = later.flatMap(parts)
    for (const p of closing) {
      p.style.transition = 'none'
      p.classList.remove('is-in')
    }
    void root.offsetHeight // 닫힌 상태를 전환 없이 한 번 계산시킨다
    for (const p of closing) p.style.removeProperty('transition')

    const io = new IntersectionObserver(
      (entries) => {
        const entered = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target as HTMLElement)
          .sort((a, b) => items.indexOf(a) - items.indexOf(b))
        let k = 0
        for (const el of entered) {
          if (el.matches('.rise-in') || el.querySelector('.rise-in')) el.style.setProperty('--i', String(++k))
          for (const p of parts(el)) p.classList.add('is-in')
          io.unobserve(el)
        }
      },
      { rootMargin: ROOT_MARGIN },
    )
    const onFocus = (e: FocusEvent) => {
      const el = later.find((it) => it.contains(e.target as Node))
      if (!el || el.classList.contains('is-in')) return
      openNow(parts(el))
      io.unobserve(el)
    }
    later.forEach((el) => io.observe(el))
    root.addEventListener('focusin', onFocus)
    return () => {
      io.disconnect()
      root.removeEventListener('focusin', onFocus)
    }
  }, [item])

  return (
    <Tag ref={ref} {...rest}>
      {children}
    </Tag>
  )
}
