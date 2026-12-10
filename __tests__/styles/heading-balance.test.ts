import { describe, expect, it } from 'vitest'
import { sourceFiles, sourceLines } from '../helpers/sourceScan'

/**
 * 블로그 큰 제목(text-4xl)은 줄바꿈 균형(text-balance)을 함께 쓴다 — 좁은 화면에서 마지막 줄에 낱말 하나만 남지 않게.
 * 그려진 값은 e2e/blog-shape.spec.ts가 보고, 여기서는 클래스를 적는 파일이 빠뜨리지 않는지 소스에서 본다.
 */
describe('블로그 큰 제목의 줄바꿈 균형', () => {
  const files = sourceFiles(['app', 'components'], /\.tsx$/)
  const heads = files.flatMap((f) =>
    sourceLines(f)
      .filter((l) => /\btext-4xl\b/.test(l.text) && /<h1\b|className=/.test(l.text) && /\bfont-bold\b/.test(l.text))
      .map((l) => ({ at: `${f}:${l.no}`, balanced: /\btext-balance\b/.test(l.text) }))
  )

  it('finds the nine files that use the big heading class', () => {
    expect(new Set(heads.map((h) => h.at.split(':')[0])).size).toBe(9)
  })

  it('every big heading carries text-balance', () => {
    expect(heads.filter((h) => !h.balanced).map((h) => h.at)).toEqual([])
  })
})
