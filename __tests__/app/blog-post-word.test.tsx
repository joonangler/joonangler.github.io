import { renderToStaticMarkup } from 'react-dom/server'
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { metadata as searchMetadata } from '@/app/(blog)/search/page'
import PostsError from '@/app/(blog)/posts/error'
import SeriesPage, { generateMetadata as seriesMeta } from '@/app/(blog)/series/[series]/page'
import TagPage, { generateMetadata as tagMeta } from '@/app/(blog)/tags/[tag]/page'
import { generateMetadata as postMeta } from '@/app/(blog)/posts/[...slug]/page'
import { getAllSeries } from '@/lib/series'
import { getAllTags } from '@/lib/tags'
import { scanCodeHits, stripComments } from '../helpers/sourceScan'

/**
 * 블로그 화면과 쪽 메타는 「글」(세는 말 「편」)을 쓴다. 「포스트」는 글 목록이 이미 쓰는 낱말과 어긋난다.
 * 그려지는 화면·메타를 직접 렌더해 보고, 소스 전체(주석 제외)도 훑는다.
 */
const WORD = '포스트'
const json = (v: unknown) => JSON.stringify(v)

describe('그려지는 화면과 메타에 「포스트」가 없다', () => {
  it('글 목록 오류 화면', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { container } = render(<PostsError error={new Error('x')} reset={() => {}} />)
    expect(container.textContent).toContain('글을 불러오는 중 오류가 발생했습니다')
    expect(container.textContent).not.toContain(WORD)
  })

  it('없는 글의 메타', async () => {
    const meta = await postMeta({ params: Promise.resolve({ slug: ['no-such-post'] }) })
    expect(meta.title).toBe('글을 찾을 수 없습니다')
    expect(meta.description).toBe('요청하신 글을 찾을 수 없습니다.')
  })

  it('검색 메타', () => {
    expect(json(searchMetadata)).not.toContain(WORD)
    expect(searchMetadata.description).toContain('블로그 글을 검색합니다')
  })

  it('시리즈 화면의 개수 줄과 메타', async () => {
    const [first] = await getAllSeries()
    const params = Promise.resolve({ series: first.slug })
    const meta = await seriesMeta({ params })
    expect(meta.description).toBe(`${first.name} 시리즈의 모든 글`)
    const html = renderToStaticMarkup(await SeriesPage({ params }))
    expect(html).toContain(`총 ${first.count}편의 글`)
    expect(html).not.toContain(WORD)
  })

  it('태그 화면의 개수 줄과 메타', async () => {
    const [first] = await getAllTags()
    const params = Promise.resolve({ tag: first.name })
    const meta = await tagMeta({ params })
    expect(meta.description).toBe(`${first.name} 태그가 달린 모든 글`)
    const html = renderToStaticMarkup(await TagPage({ params }))
    expect(html).toContain(`총 ${first.count}편의 글`)
    expect(html).not.toContain(WORD)
  })
})

describe('소스 훑기 — 주석을 뺀 코드에 「포스트」가 없다', () => {
  it('app·components·lib·content·scripts', () => {
    const hits = scanCodeHits(['app', 'components', 'lib', 'content', 'scripts'], /\.(tsx?|mjs|mdx)$/, new RegExp(WORD))
    expect(hits).toEqual([])
  })
})

describe('stripComments — 주석만 지운다', () => {
  it('drops block, JSX and line comments but keeps strings and urls', () => {
    const src = [
      "const a = '포스트' // 포스트 설명",
      '/* 포스트 */ const b = 1',
      '{/* 포스트 */}',
      "const u = 'https://x.test/포스트'",
    ].join('\n')
    const out = stripComments(src)
    expect(out).toContain("const a = '포스트'")
    expect(out).not.toContain('설명')
    expect(out.split('\n')[1]).not.toContain('포스트')
    expect(out.split('\n')[2]).not.toContain('포스트')
    expect(out).toContain("'https://x.test/포스트'")
  })

  it('keeps line numbers', () => {
    expect(stripComments('a\n/* x\ny */\nb').split('\n')).toHaveLength(4)
  })
})
