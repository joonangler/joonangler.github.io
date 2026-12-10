import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { PostCard } from '@/components/post/PostCard'
import { SearchResultCard } from '@/components/search/SearchResultCard'
import { mockPost } from '../helpers/mockData'

// 표지 있는 글이 실제 내용에 없어도 두 카드가 같은 규칙으로 표지를 자르는지 같은 자료로 견준다.
const post = { ...mockPost, coverImage: '/cover.png' }

function parts(container: HTMLElement) {
  const img = container.querySelector('img')!
  const cover = img.parentElement as HTMLElement
  const card = cover.closest('a')!.firstElementChild as HTMLElement
  const radius = (el: HTMLElement) => el.className.split(/\s+/).filter((c) => /(^|:)rounded/.test(c)).sort()
  return { card, cover, radius }
}

describe('표지 모서리', () => {
  it('search card cover has the same rounding classes as the post list card cover', () => {
    const a = parts(render(<PostCard post={post} />).container)
    const b = parts(render(<SearchResultCard result={{ ...post, score: 1, highlights: [] }} query="q" showScore={false} />).container)
    expect(b.radius(b.cover)).toEqual(a.radius(a.cover))
  })

  it('both cards clip the cover with the card itself', () => {
    const a = parts(render(<PostCard post={post} />).container)
    const b = parts(render(<SearchResultCard result={{ ...post, score: 1, highlights: [] }} query="q" showScore={false} />).container)
    expect(a.card.className).toContain('overflow-hidden')
    expect(b.card.className).toContain('overflow-hidden')
    expect(b.radius(b.card)).toEqual(a.radius(a.card))
  })
})
