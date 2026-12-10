import { describe, it, expect } from 'vitest'
import { NAMED } from '../helpers/namedColors'

/**
 * 색 이름 시험의 정규식만 따로 잰다 — 잡아야 하는 본보기와 잡으면 안 되는 본보기를 나란히 둔다.
 * (저장소 전체 검사는 지금 코드에 해당하는 줄이 없으면 정규식이 헐거워도 통과하므로, 정규식을 직접 시험한다.)
 */
const MUST_CATCH = [
  // 기본 꼴(지금도 잡는다)
  'bg-gray-900',
  'text-white',
  // 방향이 붙은 테두리
  'border-t-red-500',
  'border-b-blue-400',
  'border-l-4 border-l-gray-700',
  'border-x-zinc-800',
  'border-y-white',
  'hover:border-s-black',
  // 초점 띠의 간격 색
  'ring-offset-gray-900',
  'focus-visible:ring-offset-white',
  // 대괄호 안의 색 값
  'bg-[#fff]',
  'text-[#1a2b3c]',
  'border-[#1a2b3cdd]',
  'bg-[rgb(10,20,30)]',
  'text-[rgba(0,0,0,0.5)]',
  'border-t-[hsl(200,50%,40%)]',
  'ring-offset-[#000]',
  'shadow-[hsla(0,0%,0%,0.2)]',
  'fill-[color:#fff]',
]

const MUST_PASS = [
  // 토큰 클래스
  'text-foreground',
  'bg-card',
  'border-border',
  'ring-ring',
  'ring-offset-background',
  'border-t-border',
  'border-ink-3',
  // 색 없는 방향 테두리와 두께
  'border-l-2',
  'border-t',
  'border-x-4',
  // 대괄호 안의 길이·격자·URL 값
  'w-[120px]',
  'text-[13px]',
  'text-[length:var(--fs)]',
  'grid-cols-[1fr_auto]',
  'bg-[url(/a.png)]',
  'bg-foreground/[0.03]',
  'pl-[calc(1rem-2px)]',
  'border-[length:2px]',
  'ring-offset-[3px]',
  // 변수 참조
  'bg-[var(--surface)]',
  'text-[color:var(--ink)]',
  'border-[color:var(--hair)]',
]

describe('색 이름 정규식', () => {
  it.each(MUST_CATCH)('잡는다: %s', (cls) => {
    expect(NAMED.test(cls)).toBe(true)
  })

  it.each(MUST_PASS)('잡지 않는다: %s', (cls) => {
    expect(NAMED.test(cls)).toBe(false)
  })
})
