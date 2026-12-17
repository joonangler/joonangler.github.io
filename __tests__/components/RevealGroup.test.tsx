import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { RevealGroup } from '@/components/site/Reveal'

// 관찰자를 손으로 부른다: notify(항목들)는 그 항목들이 한 번의 알림에 함께 들어온 것이다
let observers: { cb: IntersectionObserverCallback; targets: Element[] }[] = []
class FakeObserver {
  targets: Element[] = []
  constructor(public cb: IntersectionObserverCallback) {
    observers.push(this)
  }
  observe(el: Element) {
    this.targets.push(el)
  }
  unobserve(el: Element) {
    this.targets = this.targets.filter((t) => t !== el)
  }
  disconnect() {
    this.targets = []
  }
}

// 자리: 항목의 data-top이 화면 위에서의 거리다. 화면 높이는 jsdom의 768, 발동선은 그 90px 위인 678
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const top = Number((this as HTMLElement).dataset.top ?? 0)
    return { top, bottom: top + 40, left: 0, right: 100, width: 100, height: 40, x: 0, y: top, toJSON: () => ({}) } as DOMRect
  })
})
afterEach(() => {
  observers = []
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// 제목 하나 + 줄 열넷. 줄 0 · 1은 발동선 위(600 · 650), 줄 2 · 3은 발동선과 화면 끝 사이의 띠(700 · 750), 줄 4부터 화면 밖(800~). 서버 HTML처럼 모두 열린 채(is-in)로 그린다
const ROWS = 14
const TOP = (i: number) => 600 + i * 50
function draw(titleTop = 560) {
  return render(
    <RevealGroup as="section" className="list" aria-labelledby="t" item=".title, .row">
      <h2 id="t" className="title reveal is-in" data-top={titleTop}>
        제목
      </h2>
      <ul>
        {Array.from({ length: ROWS }, (_, i) => (
          <li key={i} className="row is-in" data-top={TOP(i)}>
            <span className="part rise-in is-in">글자 {i}</span>
            <span className="rail">선</span>
          </li>
        ))}
      </ul>
    </RevealGroup>,
  )
}
const rows = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('.row')]
function notify(els: Element[]) {
  const io = observers[0]
  // 알림 안의 차례는 보장되지 않는다 — 거꾸로 넘겨 정렬을 시험한다
  const entries = [...els].reverse().map((target) => ({ target, isIntersecting: true }) as unknown as IntersectionObserverEntry)
  act(() => io.cb(entries, io as unknown as IntersectionObserver))
}
const order = (el: HTMLElement) => el.style.getPropertyValue('--i')
const open = (el: Element) => el.classList.contains('is-in')

describe('RevealGroup', () => {
  it('passes its own attributes through', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { container } = draw()
    const section = container.querySelector('section')!
    expect([section.className, section.getAttribute('aria-labelledby')]).toEqual(['list', 't'])
  })

  // 화면에 조금이라도 걸린 것은 닫지 않는다(발동선 아래의 띠 포함) — 하이드레이션 전에 보이던 글이 사라졌다 떠오르지 않게
  it('keeps everything on the first screen open, the band under the trigger line too, and closes only what is off the screen', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { container } = draw()
    const all = rows(container)
    for (const row of all.slice(0, 4)) expect([open(row), open(row.querySelector('.part')!)], row.textContent!).toEqual([true, true])
    expect(open(container.querySelector('.title')!)).toBe(true)
    for (const row of all.slice(4)) {
      expect(open(row), row.textContent!).toBe(false)
      expect(open(row.querySelector('.part')!), row.textContent!).toBe(false)
      expect(row.querySelector('.part')!.getAttribute('style') ?? '').not.toContain('transition') // 닫을 때 멈춘 전환을 되돌렸다
    }
    expect(observers).toHaveLength(1)
    expect(observers[0].targets).toEqual(all.slice(4)) // 닫은 것만 본다
  })

  it('closes the title too when it is off the screen', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { container } = draw(800)
    expect(open(container.querySelector('.title')!)).toBe(false)
    expect(observers[0].targets[0]).toBe(container.querySelector('.title'))
  })

  // 차례는 함께 들어온 줄 사이에서만 매긴다 — 줄 번호에 비례하면 맨 아래 줄은 들어온 뒤 한참 기다린다
  it('orders only the rows that came in together, so the last row starts like the first', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { container } = draw()
    const all = rows(container)
    notify([all[4], all[5]])
    expect([order(all[4]), order(all[5])]).toEqual(['1', '2'])
    notify([all[7], all[8], all[9]])
    expect([order(all[7]), order(all[8]), order(all[9])]).toEqual(['1', '2', '3'])
    notify([all[13]])
    expect(order(all[13])).toBe('1')
    expect(order(all[13])).toBe(order(all[4]))
  })

  // 제목(가림)은 차례를 세지 않는다 — 홈처럼 제목은 지연 없이, 줄은 1부터
  it('does not count the title in the order', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { container } = draw(800)
    const title = container.querySelector<HTMLElement>('.title')!
    const all = rows(container)
    notify([title, all[4]])
    expect([open(title), order(title), order(all[4])]).toEqual([true, '', '1'])
  })

  it('opens a row and the words inside it once, and leaves the decoration alone', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { container } = draw()
    const all = rows(container)
    notify([all[6]])
    expect(open(all[6])).toBe(true)
    expect(open(all[6].querySelector('.part')!)).toBe(true)
    expect(open(all[6].querySelector('.rail')!)).toBe(false) // 등장 클래스가 없는 장식은 건드리지 않는다
    expect(container.querySelectorAll('.part.is-in')).toHaveLength(5) // 첫 화면 넷 + 방금 연 하나
    expect(observers[0].targets).not.toContain(all[6]) // 한 번만
  })

  // 키보드 초점이 닫힌 줄 안으로 들어오면(화면 아래 끝 띠라 스크롤이 없어도) 그 줄만 곧바로 열고 관찰에서 뺀다
  it('opens a closed row at once when focus comes into it, and only that row', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const { container } = draw()
    const all = rows(container)
    const part = all[5].querySelector<HTMLElement>('.part')!
    act(() => {
      part.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    })
    expect([open(all[5]), open(part), part.style.transition]).toEqual([true, true, ''])
    expect(open(all[5].querySelector('.rail')!)).toBe(false)
    expect([open(all[4]), open(all[6])]).toEqual([false, false])
    expect(observers[0].targets).not.toContain(all[5])
    expect(observers[0].targets).toContain(all[6])
  })

  it('closes nothing where there is no observer', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { container } = draw()
    expect(container.querySelectorAll('.row.is-in')).toHaveLength(ROWS)
    expect(container.querySelectorAll('.part.is-in')).toHaveLength(ROWS)
  })
})
