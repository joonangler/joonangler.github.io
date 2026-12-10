import path from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computeReadingTime } from '@/lib/reading-time'
import { getPostBySlug, getPostFrontmatter } from '@/lib/mdx'
import { getAllSeries } from '@/lib/series'
import { getPostStats } from '@/lib/posts'

const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ')

describe('computeReadingTime — 글자와 숫자 값이 한 정의에서 나온다', () => {
  it('is at least one minute even when the body is empty (the unrounded value is 0)', () => {
    const r = computeReadingTime('')
    expect(r.minutes).toBe(1)
    expect(r.text).toBe('읽는 데 1분')
    expect(r.words).toBe(0)
  })

  it('treats a whitespace-only body like an empty one', () => {
    expect(computeReadingTime('  \n\n ').minutes).toBe(1)
  })

  it('rounds a short body up to one minute', () => {
    const r = computeReadingTime('안녕')
    expect(r.minutes).toBe(1)
    expect(r.text).toBe('읽는 데 1분')
    expect(r.words).toBe(2)
  })

  it.each([1, 200, 201, 400, 401, 1000])('text names the same minutes as the number for %i words', (n) => {
    const r = computeReadingTime(words(n))
    expect(r.text).toBe(`읽는 데 ${r.minutes}분`)
    expect(r.minutes).toBe(Math.max(1, Math.ceil(n / 200)))
  })
})

// 합계를 쓰는 곳(시리즈 총 읽는 시간, 블로그 통계)과 두 읽기 경로(본문 읽기·머리말 읽기)가 같은 값을 쓰는지 본다.
// 본문이 빈 글이 든 초안 폴더를 가리킨다.
describe('본문이 빈 글을 센다', () => {
  beforeEach(() => {
    vi.stubEnv('INCLUDE_DRAFTS', '1')
    vi.stubEnv('DRAFTS_DIR', path.resolve(__dirname, '../fixtures/reading-time'))
  })
  afterEach(() => vi.unstubAllEnvs())

  it('both read paths agree and neither gives 0 minutes', async () => {
    const full = await getPostBySlug('rt-empty')
    const head = getPostFrontmatter('rt-empty')
    expect(full?.readingTime.minutes).toBe(1)
    expect(head?.readingTime?.minutes).toBe(1)
    expect(head?.readingTime).toEqual(full?.readingTime)
  })

  it('series total counts the empty post as one minute', async () => {
    const series = (await getAllSeries()).find((s) => s.slug === 'reading-time')
    expect(series?.count).toBe(2)
    // 빈 글 1분 + 한 낱말 글 1분 — 합계가 0분짜리 글을 빼면 1이 된다
    expect(series?.totalReadingTime).toBe(2)
  })

  it('blog stats count every post as at least one minute', async () => {
    const stats = await getPostStats()
    // 글마다 1분 이상이면 총합은 글 수보다 작을 수 없다 — 빈 글이 0분이면 글 수보다 1 모자란다
    expect(stats.totalReadingMinutes).toBeGreaterThanOrEqual(stats.totalPosts)
    expect(stats.averageReadingTime).toBeGreaterThanOrEqual(1)
  })
})
