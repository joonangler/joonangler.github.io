import { describe, expect, it } from 'vitest'
import { sourceFiles, sourceLines } from '../helpers/sourceScan'

/**
 * 블로그의 큰 제목은 줄바꿈 균형(text-balance)을 함께 쓴다 — 좁은 화면에서 마지막 줄에 낱말 하나만 남지 않게.
 * 그려진 값은 e2e/blog-shape.spec.ts가 보고, 여기서는 클래스를 적는 파일이 빠뜨리지 않는지 소스에서 본다.
 * 화면의 제목은 사이트 규칙(.blog-head)으로 옮겨 가서 text-4xl을 쓰는 것은 글 상세의 제목과 본문 안의 h1뿐이다.
 */
describe('블로그 큰 제목의 줄바꿈 균형', () => {
  const files = sourceFiles(['app', 'components'], /\.tsx$/)
  const heads = files.flatMap((f) =>
    sourceLines(f)
      .filter((l) => /\btext-4xl\b/.test(l.text) && /<h1\b|className=/.test(l.text) && /\bfont-bold\b/.test(l.text))
      .map((l) => ({ at: `${f}:${l.no}`, balanced: /\btext-balance\b/.test(l.text) }))
  )

  it('finds the two files that still use the big heading class', () => {
    expect(new Set(heads.map((h) => h.at.split(':')[0]))).toEqual(
      new Set(['components/mdx/MDXComponents.tsx', 'components/post/PostHeader.tsx'])
    )
  })

  it('every big heading carries text-balance', () => {
    expect(heads.filter((h) => !h.balanced).map((h) => h.at)).toEqual([])
  })

  // 화면 제목은 .blog-head 안의 h1이다 — 줄 균형은 클래스로 건다. 이 h1을 그리는 곳을 찾아 빠뜨리지 않는지 본다.
  it('every page title drawn inside .blog-head carries text-balance', () => {
    const titles = files.flatMap((f) =>
      sourceLines(f)
        .filter((l) => /<h1\b/.test(l.text))
        .filter((l) => f.startsWith('components/blog/') || f.startsWith('app/(blog)/search/'))
        .map((l) => ({ at: `${f}:${l.no}`, balanced: /\btext-balance\b/.test(l.text) }))
    )
    expect(titles.length).toBeGreaterThanOrEqual(2) // BlogHead와 검색 대기 자리
    expect(titles.filter((t) => !t.balanced).map((t) => t.at)).toEqual([])
  })
})
