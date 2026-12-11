import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PostCard } from '@/components/post/PostCard'
import { SeriesCard } from '@/components/series/SeriesCard'
import { mockPost } from '../helpers/mockData'
import type { SeriesInfo } from '@/types/post'

// 초점 규칙(.blog-card:focus-visible)이 걸리려면 카드를 감싸는 링크가 이 이름을 달고 있어야 한다
describe('blog card links carry the focus hook', () => {
  it('post card link', () => {
    render(<PostCard post={mockPost} />)
    expect(screen.getByRole('link').classList.contains('blog-card')).toBe(true)
  })
  it('series card link', () => {
    const series: SeriesInfo = {
      name: '시리즈', slug: 'series', count: 1, totalReadingTime: 1, posts: [mockPost],
    } as SeriesInfo
    render(<SeriesCard series={series} />)
    expect(screen.getByRole('link').classList.contains('blog-card')).toBe(true)
  })
})
