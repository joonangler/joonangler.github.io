import { describe, expect, it } from 'vitest'
import { scanHits } from '../helpers/sourceScan'

// 시리즈 순서는 「N편」으로 쓴다. 영어 낱말 「Part」는 그려지는 화면에도, 주석으로 꺼 둔 줄에도 남기지 않는다
// (꺼 둔 줄은 켜질 때 그대로 화면이 된다).
describe('시리즈 순서의 영어 낱말', () => {
  it('app·components에 「Part」가 없다(주석 포함)', () => {
    expect(scanHits(['app', 'components'], /\.(tsx?|css)$/, /\bPart\b/)).toEqual([])
  })
})
