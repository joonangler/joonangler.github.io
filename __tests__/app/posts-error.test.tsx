import fs from 'fs'
import path from 'path'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import PostsError from '@/app/(blog)/posts/error'

const css = fs.readFileSync(path.resolve(__dirname, '../../app/globals.css'), 'utf8')

// 사이트의 키보드 초점 표시 목록: `outline: 2px solid var(--ink); outline-offset: 3px;`를 거는 규칙의 선택자들.
function focusSelectors(): string[] {
  const out: string[] = []
  const re = /([^{}]+)\{\s*outline:\s*2px solid var\(--ink\);\s*outline-offset:\s*3px;\s*\}/g
  for (const m of css.matchAll(re)) out.push(...m[1].split(',').map((s) => s.trim()))
  return out
}

describe('글 목록 오류 화면', () => {
  it('retry button is the site button (pill, primary) and takes the site focus rule instead of its own ring', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<PostsError error={new Error('x')} reset={() => {}} />)
    const button = screen.getByRole('button', { name: '다시 시도' })
    const classes = button.className.split(/\s+/)
    expect(classes).toContain('btn')
    expect(classes).toContain('btn-primary')
    const hook = classes.find((c) => c.startsWith('posts-error'))
    expect(hook).toBeTruthy()
    expect(focusSelectors()).toContain(`.${hook}:focus-visible`)
    expect(button.className).not.toMatch(/ring|outline-hidden|rounded-md|bg-primary/)
  })
})

describe('블로그 카드의 초점', () => {
  it('card links are in the site focus list', () => {
    expect(focusSelectors()).toContain('.blog-card:focus-visible')
  })
})
