import { expect, type Page } from '@playwright/test'

/**
 * 블로그 화면과 사이트 화면을 같은 실행에서 재어 견주는 도우미.
 * 기준은 서비스 「준비 중」 화면(/services/ — 띠 없는 사이트 화면이고 제목·한 줄·여백이 이 화면의 값이다).
 * 값은 코드에 적지 않고 사이트 화면에서 그때그때 읽는다 — 사이트 값이 바뀌면 블로그도 따라와야 시험이 통과한다.
 */

export const REFERENCE = '/services/'

export interface TextStyle {
  fontSize: string
  fontWeight: string
  letterSpacing: string
  lineHeight: string
  color: string
  textAlign: string
}

export interface Measured {
  /** main 안 첫 글자의 왼쪽 x */
  firstTextLeft: number
  /** 첫 보이는 요소(제목·문단·내비·목록…)의 위 y — 링크는 누르는 자리를 위해 음수 여백을 쓰므로 빼고 잰다 */
  firstContentTop: number
  /** main 안 마지막 보이는 요소의 아래에서 main 안 마지막 덩어리의 아래까지 — 본문 끝 아래 여백 */
  bottomGap: number
  /** 화면 칸(.blog-main · .services-pending)의 아래 안쪽 여백 — 칸의 규칙값 */
  wrapPaddingBottom: number
  footerTop: number
  mainEnd: number
  lastContentBottom: number
  /** 바닥글 이름의 왼쪽 x */
  footerNameLeft: number
  /** 보이는 h1(없으면 null) */
  h1: (TextStyle & { left: number; text: string }) | null
  /** h1 아래 한 줄(.blog-head__lead 또는 .services-pending__lead) */
  lead: (TextStyle & { text: string }) | null
}

/** 화면이 자리 잡은 뒤(글꼴·하이드레이션) 잰다. */
export async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}

export async function measure(page: Page): Promise<Measured> {
  return page.evaluate(() => {
    const main = document.querySelector('main')!
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return r.width > 4 && r.height > 4 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('.sr-only, aside')
    }
    const style = (el: Element): TextStyleRaw => {
      const cs = getComputedStyle(el)
      return {
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight,
        letterSpacing: cs.letterSpacing,
        lineHeight: cs.lineHeight,
        color: cs.color,
        textAlign: cs.textAlign,
      }
    }
    type TextStyleRaw = Record<'fontSize' | 'fontWeight' | 'letterSpacing' | 'lineHeight' | 'color' | 'textAlign', string>
    const textLeft = (el: Element) => {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      while (w.nextNode()) {
        const t = w.currentNode as Text
        if (!t.data.trim() || !visible(t.parentElement!)) continue
        const r = document.createRange()
        r.selectNodeContents(t)
        return r.getBoundingClientRect().left
      }
      return NaN
    }

    const FIRST = 'h1, h2, h3, p, img, nav, li, button, input'
    const first = [...main.querySelectorAll(FIRST)].find(visible)
    const LAST = 'h1, h2, h3, p, img, a, li, button, input'
    const bottoms = [...main.querySelectorAll(LAST)].filter(visible).map((el) => el.getBoundingClientRect().bottom)
    // 짧은 화면에서는 main이 늘어나 바닥글이 화면 아래에 붙는다 — 화면 높이에 흔들리지 않게 main 안 마지막 덩어리(내용 크기 그대로)의 아래를 끝으로 쓴다.
    // 긴 화면에서는 이 아래가 곧 바닥글의 위다(아래 시험이 따로 본다).
    const end = main.lastElementChild!.getBoundingClientRect().bottom
    const h1El = [...main.querySelectorAll('h1')].find(visible)
    const leadEl = main.querySelector('.blog-head__lead, .services-pending__lead')

    return {
      firstTextLeft: textLeft(main),
      firstContentTop: first ? first.getBoundingClientRect().top : NaN,
      bottomGap: end - Math.max(...bottoms),
      wrapPaddingBottom: parseFloat(getComputedStyle(main.querySelector('.blog-main, .services-pending')!).paddingBottom),
      footerTop: document.querySelector('footer')!.getBoundingClientRect().top,
      mainEnd: end,
      lastContentBottom: Math.max(...bottoms),
      footerNameLeft: document.querySelector('.site-footer__name')!.getBoundingClientRect().left,
      h1: h1El ? { ...style(h1El), left: textLeft(h1El), text: h1El.textContent!.trim() } : null,
      lead: leadEl && visible(leadEl) ? { ...style(leadEl), text: leadEl.textContent!.trim() } : null,
    }
  })
}

export const near = (a: number, b: number, tol = 0.6) => Math.abs(a - b) <= tol

/** 사이트 기준 화면(/services/)을 열어 잰다. 양성 대조: 값을 읽지 못했다면 블로그와 NaN끼리 견주게 된다. */
export async function measureSite(page: Page): Promise<Measured> {
  await page.goto(REFERENCE)
  await settle(page)
  const site = await measure(page)
  expect(site.h1, 'site reference h1').not.toBeNull()
  expect(site.lead, 'site reference lead').not.toBeNull()
  expect(Number.isFinite(site.firstContentTop) && Number.isFinite(site.bottomGap) && Number.isFinite(site.firstTextLeft), 'site measures are numbers').toBe(true)
  expect(near(site.firstTextLeft, site.footerNameLeft), 'site first glyph sits on the footer name line').toBe(true)
  return site
}

export async function measureBlog(page: Page, path: string): Promise<Measured> {
  await page.goto(path)
  await settle(page)
  const blog = await measure(page)
  expect(Number.isFinite(blog.firstContentTop) && Number.isFinite(blog.bottomGap) && Number.isFinite(blog.firstTextLeft), `${path}: blog measures are numbers`).toBe(true)
  return blog
}

/** 정렬을 뺀 계산값 — 정렬은 start와 left가 같은 뜻이라 따로 본다 */
export function valuesOf(t: TextStyle): Omit<TextStyle, 'textAlign'> {
  return { fontSize: t.fontSize, fontWeight: t.fontWeight, letterSpacing: t.letterSpacing, lineHeight: t.lineHeight, color: t.color }
}
