import { test, expect, type Locator, type Page } from '@playwright/test'
import { BLOG_PAGES } from './helpers/blog-pages'

// 블로그 본문 칸의 모양: 상자 둥글기, 큰 제목 줄바꿈, 좁은 화면의 누르는 자리.
// 둥글기와 크기는 계산 스타일·상자 크기로 잰다(클래스 이름이 아니라 그려지는 값).

const px = (loc: Locator, prop: string) =>
  loc.evaluate((el, p) => parseFloat(getComputedStyle(el).getPropertyValue(p)), prop)
const corners = async (loc: Locator) => ({
  tl: await px(loc, 'border-top-left-radius'),
  tr: await px(loc, 'border-top-right-radius'),
  bl: await px(loc, 'border-bottom-left-radius'),
  br: await px(loc, 'border-bottom-right-radius'),
})
// 상자 안쪽 줄의 둥글기는 바깥 둥글기에서 안쪽 여백(테두리 1px)을 뺀 값을 따른다
const BORDER = 1

async function codeBlockRadius(page: Page) {
  await page.goto('/posts/kitchen-sink/')
  return px(page.getByRole('region', { name: /코드/ }).first(), 'border-top-left-radius')
}
const boxOf = (loc: Locator) => loc.locator('xpath=ancestor::div[contains(@class,"bg-card")][1]')

test.describe('본문 칸 상자의 둥글기', () => {
  test.use({ viewport: { width: 390, height: 900 } })

  test('series navigation boxes and its rows follow the code block radius', async ({ page }) => {
    const code = await codeBlockRadius(page)
    expect(code).toBeGreaterThan(8) // 코드 블록의 둥글기를 실제로 읽었다
    await page.goto('/posts/e2e-series-2/')
    await page.waitForLoadState('networkidle')
    const toggles = page.getByRole('button', { name: '이 시리즈의 글 모두 보기' })
    expect(await toggles.count()).toBe(2) // 위쪽 상자와 아래쪽 상자
    for (const [i, name] of ['top', 'bottom'].entries()) {
      const toggle = toggles.nth(i)
      const box = boxOf(toggle)
      const outer = await corners(box)
      expect(outer, `${name} box`).toEqual({ tl: code, tr: code, bl: code, br: code })
      const inner = code - BORDER
      // 접혀 있으면 토글 줄이 상자 바닥 모서리에 닿는다
      expect(await corners(toggle), `${name} toggle collapsed`).toMatchObject({ bl: inner, br: inner })
      await toggle.click()
      // 펼치면 토글 줄 아래에 목록이 붙어 모서리에서 떨어지고, 마지막 목록 줄이 바닥 모서리에 닿는다
      expect(await corners(toggle), `${name} toggle expanded`).toMatchObject({ bl: 0, br: 0 })
      const last = box.locator('#series-posts-list li:last-child > *').first()
      expect(await corners(last), `${name} last row`).toMatchObject({ bl: inner, br: inner })
    }
    // 아래쪽 상자의 이전·다음 글 칸은 윗모서리에 닿는다
    const bottom = boxOf(toggles.nth(1))
    expect(await corners(bottom.getByRole('link', { name: /이전 글/ })), 'previous link').toMatchObject({ tl: code - BORDER })
    expect(await corners(bottom.getByRole('link', { name: /다음 글/ })), 'next link').toMatchObject({ tr: code - BORDER })
  })

  test('the collapsible table of contents follows the code block radius', async ({ page }) => {
    const code = await codeBlockRadius(page)
    const details = page.locator('details:has(summary)').first()
    const summary = details.locator('summary')
    expect(await corners(details)).toEqual({ tl: code, tr: code, bl: code, br: code })
    const inner = code - BORDER
    // 닫혀 있으면 머리 줄이 네 모서리에 모두 닿는다
    expect(await corners(summary), 'closed').toEqual({ tl: inner, tr: inner, bl: inner, br: inner })
    await summary.click()
    // 열리면 머리 줄은 윗모서리만 닿는다
    expect(await corners(summary), 'open').toEqual({ tl: inner, tr: inner, bl: 0, br: 0 })
  })
})

// 한글은 낱말 사이에서만 끊기고(word-break: keep-all) 균형은 그 위에서 줄 길이를 맞춘다 — 낱말이 쪼개지지 않아야 한다
const LONG_TITLE = '스크립트가 꺼진 기기에서도 글이 읽히는지 확인하며 겪은 일과 다음에 할 것'

async function lines(h1: Locator): Promise<string[]> {
  return h1.evaluate((el, title) => {
    el.textContent = title
    const node = el.firstChild as Text
    const out: string[] = []
    let top: number | null = null
    let cur = ''
    for (let i = 0; i < node.length; i++) {
      const r = document.createRange()
      r.setStart(node, i)
      r.setEnd(node, i + 1)
      const rect = r.getClientRects()[0]
      if (!rect) continue
      if (top !== null && Math.abs(rect.top - top) > 4) {
        out.push(cur.trim())
        cur = ''
      }
      top = rect.top
      cur += node.data[i]
    }
    out.push(cur.trim())
    return out
  }, LONG_TITLE)
}

test.describe('블로그 큰 제목의 줄바꿈', () => {
  for (const path of BLOG_PAGES) {
    test(`${path}: every h1 asks for balanced lines`, async ({ page }) => {
      await page.goto(path)
      const h1s = page.locator('main h1')
      expect(await h1s.count()).toBeGreaterThan(0)
      for (let i = 0; i < (await h1s.count()); i++) {
        expect(await h1s.nth(i).evaluate((el) => getComputedStyle(el).textWrapStyle), `h1 ${i}`).toBe('balance')
      }
    })
  }

  test.describe('narrow', () => {
    test.use({ viewport: { width: 320, height: 800 } })

    test('a long title leaves no one-character last line and no word is split', async ({ page }) => {
      await page.goto('/posts/kitchen-sink/')
      await page.waitForLoadState('networkidle')
      const result = await lines(page.locator('main h1').first())
      expect(result.length).toBeGreaterThan(2) // 좁은 폭에서 실제로 여러 줄이 됐다
      expect(result.join(' ')).toBe(LONG_TITLE) // 줄은 낱말 사이에서만 끊겼다
      expect(result[result.length - 1].replace(/\s/g, '').length).toBeGreaterThanOrEqual(2)
    })
  })
})

// 좁은 화면에서 누르는 것은 44px 이상이다. 보이지 않는 덧면(::after)으로 넓히는 곳은 덧면까지 잰다.
// 이웃한 누르는 자리끼리는 겹치지 않는다(맞닿는 것은 괜찮다).
const MIN = 44

async function hitBoxes(loc: Locator) {
  return loc.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect()
      const a = getComputedStyle(el, '::after')
      const wide = a.content !== 'none' && a.position === 'absolute'
      const w = wide ? Math.max(r.width, parseFloat(a.width)) : r.width
      const h = wide ? Math.max(r.height, parseFloat(a.height)) : r.height
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      return { name: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 20), w, h, left: cx - w / 2, top: cy - h / 2 }
    })
  )
}
type Hit = Awaited<ReturnType<typeof hitBoxes>>[number]
const overlap = (a: Hit, b: Hit) =>
  Math.max(0, Math.min(a.left + a.w, b.left + b.w) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.top + a.h, b.top + b.h) - Math.max(a.top, b.top))

function expectBig(boxes: Hit[], what: string) {
  expect(boxes.length, `${what}: found`).toBeGreaterThan(0)
  for (const b of boxes) {
    expect(b.w, `${what} ${b.name} width`).toBeGreaterThanOrEqual(MIN - 0.01)
    expect(b.h, `${what} ${b.name} height`).toBeGreaterThanOrEqual(MIN - 0.01)
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++)
      expect(overlap(boxes[i], boxes[j]), `${what}: ${boxes[i].name} and ${boxes[j].name} overlap`).toBeLessThan(0.5)
}

for (const width of [320, 390]) {
  test.describe(`누르는 자리 ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('page number links are at least 44px and do not overlap', async ({ page }) => {
      await page.goto('/posts/')
      await page.waitForLoadState('networkidle')
      const links = page.locator('nav[aria-label="페이지 이동"] a')
      expect(await links.count()).toBeGreaterThan(1)
      expectBig(await hitBoxes(links), 'pagination')
    })

    test('the collapsible contents header and links are at least 44px and do not overlap', async ({ page }) => {
      await page.goto('/posts/kitchen-sink/')
      await page.waitForLoadState('networkidle')
      const details = page.locator('details:has(summary)').first()
      expectBig(await hitBoxes(details.locator('summary')), 'toc header')
      await details.locator('summary').click()
      const links = details.locator('nav a')
      expect(await links.count()).toBeGreaterThan(2) // 둘째·셋째 제목까지 든 목차
      expectBig(await hitBoxes(links), 'toc links')
    })

    test('the narrowed areas do not scroll the page sideways', async ({ page }) => {
      const over = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      await page.goto('/posts/')
      await page.waitForLoadState('networkidle')
      expect(await over(), '/posts/').toBeLessThanOrEqual(0)
      await page.goto('/posts/kitchen-sink/')
      await page.waitForLoadState('networkidle')
      await page.locator('details:has(summary) summary').first().click()
      expect(await over(), '/posts/kitchen-sink/ with the contents open').toBeLessThanOrEqual(0)
    })
  })
}
