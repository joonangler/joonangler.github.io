import fs from 'fs'
import { describe, expect, it } from 'vitest'

/**
 * 내비 접힘 경계의 맞물림. 폭이 어떤 값이든(344와 345 사이의 소수 포함) 접힘 블록과 한 줄 블록 가운데 정확히 하나만 걸려야 한다.
 * 「N 이하」와 「N + 1 이상」을 짝지으면 그 사이의 소수 폭에서 둘 다 거짓이 되어, 좁은 폭용 규칙 없이 넓은 화면의 기본 내비가 놓인다.
 * 브라우저를 쓰지 않고 소스에서 두 조건을 읽어 가린다 — 폭과 무관하게 경계가 맞물린다는 것을 본다.
 */

const css = fs.readFileSync('app/globals.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const siteNav = fs.readFileSync('components/site/SiteNav.tsx', 'utf8')
const e2eHelper = fs.readFileSync('e2e/helpers/nav.ts', 'utf8')

/** 미디어 질의 하나를 폭 w(CSS px)에서 가린다. min-width · max-width · and · 맨 앞의 「not all and」만 읽고, 다른 꼴이면 던진다. */
function matches(query: string, w: number): boolean {
  let q = query.trim()
  const negate = q.startsWith('not all and ')
  if (negate) q = q.slice('not all and '.length)
  const ok = q.split(/\s+and\s+/).every((term) => {
    const m = term.trim().match(/^\(\s*(min|max)-width:\s*([\d.]+)px\s*\)$/)
    if (!m) throw new Error(`읽을 수 없는 조건: ${term}`)
    return m[1] === 'min' ? w >= Number(m[2]) : w <= Number(m[2])
  })
  return negate ? !ok : ok
}

const mediaQueries = [...css.matchAll(/@media\s+([^{]+)\{/g)].map((m) => m[1].trim().replace(/\s+/g, ' '))
const foldQueries = mediaQueries.filter((q) => q.startsWith('not all and (min-width:'))
const lineQueries = mediaQueries.filter((q) => /^\(min-width: [\d.]+px\) and \(max-width: [\d.]+px\)$/.test(q))

describe('nav fold boundary', () => {
  it('has exactly one folded-layout block and one narrow one-row block in the stylesheet', () => {
    expect(foldQueries).toHaveLength(1)
    expect(lineQueries).toHaveLength(1)
  })

  const fold = foldQueries[0]
  const line = lineQueries[0]
  const lineTop = Number(line.match(/max-width: ([\d.]+)px/)![1])

  // 소수 폭이 들어간다: 344.001 · 344.5 · 344.999는 접힘, 345부터는 한 줄. 한 줄 블록의 위끝(860)까지 정확히 하나, 그 위는 둘 다 아니다.
  const WIDTHS_ONE_BLOCK = [0, 1, 319.5, 320, 343.999, 344, 344.001, 344.5, 344.999, 345, 345.001, 345.5, 360, 500.5, 768, 859.999, lineTop]
  it.each(WIDTHS_ONE_BLOCK)('exactly one of the two blocks applies at %spx', (w) => {
    expect([matches(fold, w), matches(line, w)].filter(Boolean)).toHaveLength(1)
  })
  it.each([lineTop + 1, 1024, 1440.5])('neither block applies at %spx (the wide nav)', (w) => {
    expect(matches(fold, w)).toBe(false)
    expect(matches(line, w)).toBe(false)
  })
  it('folds just below the boundary and not at it', () => {
    const below = Number(fold.match(/min-width: ([\d.]+)px/)![1])
    expect(matches(fold, below - 0.001)).toBe(true)
    expect(matches(fold, below)).toBe(false)
  })

  it('reads the same boundary number in the stylesheet, the component and the e2e helper', () => {
    const cssBelow = Number(fold.match(/min-width: ([\d.]+)px/)![1])
    const lineBelow = Number(line.match(/min-width: ([\d.]+)px/)![1])
    const component = Number(siteNav.match(/const NAV_FOLD_BELOW = (\d+)/)![1])
    const helper = Number(e2eHelper.match(/export const NAV_FOLD_BELOW = (\d+)/)![1])
    expect([cssBelow, lineBelow, component, helper]).toEqual([component, component, component, component])
  })

  it('asks the component and the e2e helper the same query the folded block uses', () => {
    const n = siteNav.match(/const NAV_FOLD_BELOW = (\d+)/)![1]
    const componentQuery = siteNav.match(/const FOLDED_QUERY = `([^`]+)`/)![1].replace('${NAV_FOLD_BELOW}', n)
    const helperQuery = e2eHelper.match(/matchMedia\(`([^`]+)`\)/)![1].replace('${below}', n)
    expect(componentQuery).toBe(fold)
    expect(helperQuery).toBe(fold)
  })

  it('keeps no gapped form (max-width one below the boundary) in the stylesheet', () => {
    const n = Number(siteNav.match(/const NAV_FOLD_BELOW = (\d+)/)![1])
    expect(css).not.toMatch(new RegExp(`max-width:\\s*${n - 1}px`))
  })
})
