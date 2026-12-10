import { describe, it, expect } from 'vitest'
import { UNNAMED_OPACITY } from '../helpers/unnamedOpacity'
import { scanHits } from '../helpers/sourceScan'

/**
 * 글자색에 불투명도를 붙인 면 클래스(bg-foreground/10 …)는 이름 없는 꼴이다.
 * 올림(10%)·현재(5%)·검색 강조(20%)·코드 강조(3%)는 전역 스타일의 이름으로만 쓴다.
 */
describe('이름 없는 불투명도 면', () => {
  it('app·components에 글자색 불투명도 면 클래스가 없다', () => {
    expect(scanHits(['app', 'components'], /\.(tsx?|css)$/, UNNAMED_OPACITY)).toEqual([])
  })
})

/**
 * 정규식만 따로 잰다 — 저장소 전체 검사는 해당하는 줄이 없으면 정규식이 헐거워도 통과하므로
 * 잡아야 하는 본보기와 잡으면 안 되는 본보기를 나란히 둔다.
 */
const MUST_CATCH = [
  'bg-foreground/10',
  'hover:bg-foreground/10',
  'focus-visible:bg-foreground/5',
  'bg-foreground/20',
  'bg-foreground/[0.03]',
  'border-foreground/10',
  'border-t-foreground/20',
  'ring-foreground/20',
  'divide-y divide-foreground/10',
  'from-foreground/5',
  '@apply -mx-4 bg-foreground/[0.03] pr-4',
]

const MUST_PASS = [
  // 이름 붙은 면
  'bg-lift',
  'hover:bg-lift',
  'bg-reading',
  'bg-match',
  'bg-code-mark',
  // 글자 자체의 불투명도는 면이 아니다
  'hover:text-foreground/80',
  'text-muted-foreground/80',
  // 다른 색 토큰과 불투명도 없는 글자색
  'bg-foreground',
  'text-foreground',
  'bg-primary/90',
  'bg-muted/50',
  'bg-card',
  'border-border',
]

describe('이름 없는 불투명도 정규식', () => {
  it.each(MUST_CATCH)('잡는다: %s', (cls) => {
    expect(UNNAMED_OPACITY.test(cls)).toBe(true)
  })

  it.each(MUST_PASS)('잡지 않는다: %s', (cls) => {
    expect(UNNAMED_OPACITY.test(cls)).toBe(false)
  })
})
