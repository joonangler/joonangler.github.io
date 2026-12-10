import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RelatedPosts } from '@/components/post/RelatedPosts'
import { mockPost } from '../helpers/mockData'

// 이 부품은 글 화면에서 꺼져 있다 — 켜질 때 시리즈 순서가 영어 낱말로 나오지 않게 지금 맞춰 둔다.
describe('RelatedPosts — 시리즈 순서', () => {
  it('writes the series order as 「N편」, the same form the series navigation uses', () => {
    render(<RelatedPosts posts={[{ ...mockPost, series: '시험 시리즈', seriesOrder: 2 }]} />)
    expect(screen.getByText(/시험 시리즈 · 2편/)).toBeInTheDocument()
    expect(screen.queryByText(/Part/)).toBeNull()
  })
})
