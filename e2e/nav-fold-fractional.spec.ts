import { test as base, expect, chromium, type Browser, type Page } from '@playwright/test'
import { NAV_FOLD_BELOW, openNavTabs } from './helpers/nav'

/**
 * 접힘 경계의 소수 폭. 화면 배율이 정수가 아닌 환경에서는 쪽이 본 폭이 344와 345 사이의 소수가 될 수 있다.
 * 그 폭에서도 접힘 블록과 한 줄 블록 가운데 정확히 하나가 걸려야 한다 — 「max-width: 344px」와 「min-width: 345px」를 짝지으면 둘 다 거짓이 된다.
 *
 * **chromium 프로젝트에서만 돈다**(playwright.config.ts가 다른 프로젝트에서는 이 파일을 빼 둔다). 소수 폭을 만드는 방법이 chromium에만 있다:
 * 브라우저를 `--force-device-scale-factor`(정수가 아닌 배율)와 `--window-size`로 띄우면 창의 장치 화소 수를 배율로 나눈 값이 쪽의 CSS 폭이 된다.
 * 뷰포트를 정수로 주는 `setViewportSize`는 소수를 받지 않고, WebKit은 같은 길이 없다(미디어 질의가 보는 폭이 늘 정수다).
 * `innerWidth`는 정수로 반올림되므로 증거가 아니다 — 쪽이 본 폭은 `matchMedia`의 min-width 질의로 잰다.
 */

/** 시험마다 자기 브라우저를 정수가 아닌 배율 · 창 폭으로 띄운다(launchOptions는 describe 안에서 쓸 수 없어 직접 띄운다). 끝나면 띄운 브라우저를 모두 닫는다. */
const test = base.extend<{ scaledPage: (scale: number, windowWidth: number) => Promise<Page> }>({
  scaledPage: async ({ baseURL }, use) => {
    const launched: Browser[] = []
    await use(async (scale, windowWidth) => {
      const browser = await chromium.launch({ args: [`--force-device-scale-factor=${scale}`, `--window-size=${windowWidth},800`] })
      launched.push(browser)
      // 프로젝트 기본값(Desktop Chrome의 deviceScaleFactor 1)은 null 뷰포트와 함께 못 쓴다 — 비워서 실제 창의 배율(위 인자)을 쓴다.
      const context = await browser.newContext({ viewport: null, deviceScaleFactor: undefined, baseURL })
      return context.newPage()
    })
    await Promise.all(launched.map((b) => b.close()))
  },
})

const W = NAV_FOLD_BELOW
// 창 폭(CSS px)과 배율. 쪽이 본 폭은 창 장치 화소 ÷ 배율: 배율 1.55 · 창 344 → 344.52, 배율 1.1 · 창 344 → 344.55, 배율 1.55 · 창 345 → 345.16, 배율 1.55 · 창 320 → 320.
const SCALES = [1.55, 1.1]

const nav = (page: Page) => page.getByRole('navigation', { name: '사이트' })
const menuButton = (page: Page) => nav(page).getByRole('button', { name: '메뉴' })
const tabLinks = (page: Page) => page.locator('#site-nav-tabs a')
const panelOpen = (page: Page) => page.locator('#site-nav-tabs').evaluate((el) => el.matches(':popover-open'))

/** 쪽이 본 폭(CSS px)을 matchMedia min-width 이분 탐색으로 잰다. 브라우저의 질의 비교가 1/64px 안쪽으로 관대해 정수 폭도 +0.016쯤 나오므로 그만큼 뺀다. */
async function seenWidth(page: Page): Promise<number> {
  const raw = await page.evaluate(() => {
    let lo = 0
    let hi = 4000
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2
      if (matchMedia(`(min-width: ${mid}px)`).matches) lo = mid
      else hi = mid
    }
    return lo
  })
  return Math.round((raw - 0.0156) * 100) / 100
}

/** 어느 블록이 걸렸는가 — 블록마다 그 블록에만 있는 속성의 계산값으로 가른다(접힘: 좌우 끝 정렬 · 한 줄: 줄바꿈 + 26px 모서리 · 둘 다 아니면 넓은 화면 기본). */
async function appliedBlock(page: Page): Promise<'fold' | 'one-row' | 'neither' | 'both'> {
  const { justify, wrap, radius } = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('.site-nav')!)
    return { justify: cs.justifyContent, wrap: cs.flexWrap, radius: cs.borderRadius }
  })
  const fold = justify === 'space-between'
  const oneRow = wrap === 'wrap' && radius === '26px'
  return fold && oneRow ? 'both' : fold ? 'fold' : oneRow ? 'one-row' : 'neither'
}

/** 창 폭(CSS px)을 바꾼다 — 띄운 창 그대로, 배율은 유지된다. */
async function resizeWindow(page: Page, width: number) {
  const cdp = await page.context().newCDPSession(page)
  const { windowId } = await cdp.send('Browser.getWindowForTarget')
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width, height: 800 } })
  await cdp.detach()
}

async function openHome(page: Page) {
  await page.goto('/')
  await page.waitForLoadState('networkidle') // 하이드레이션 전에는 단추가 아무 일도 하지 않는다
  await page.evaluate(() => document.fonts.ready)
}

for (const scale of SCALES) {
  test.describe(`screen scale ${scale}, window ${W - 1}px wide`, () => {
    test('the page sees a width between 344 and 345 (positive control: the method makes a fractional width)', async ({ scaledPage }) => {
      const page = await scaledPage(scale, W - 1)
      await openHome(page)
      const seen = await seenWidth(page)
      expect(seen).toBeGreaterThan(W - 1 + 0.1)
      expect(seen).toBeLessThan(W - 0.1)
      // 같은 값을 따로 재는 둘: 100vw 상자와 visualViewport가 정수로 맞춰지지 않았다
      const vw = await page.evaluate(() => {
        const probe = document.createElement('div')
        probe.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:1px'
        document.body.append(probe)
        const width = probe.getBoundingClientRect().width
        probe.remove()
        return { width, visual: window.visualViewport!.width }
      })
      expect(Number.isInteger(vw.width)).toBe(false)
      expect(vw.visual).toBeCloseTo(vw.width, 1)
    })

    test('the folded block applies: the menu button shows and no tab is visible until it is pressed', async ({ scaledPage }) => {
      const page = await scaledPage(scale, W - 1)
      await openHome(page)
      // 이 시험이 소수 폭에서 도는 것을 여기서도 단정한다(배율이 정수가 되면 틈이 없는 폭에서 통과해 버린다)
      const seen = await seenWidth(page)
      expect(seen).toBeGreaterThan(W - 1 + 0.1)
      expect(seen).toBeLessThan(W - 0.1)
      expect(await appliedBlock(page)).toBe('fold')
      await expect(menuButton(page)).toBeVisible()
      await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
      for (const name of ['작업', '블로그', '소개']) await expect(page.locator('#site-nav-tabs').getByRole('link', { name, exact: true })).toBeHidden()
      // 폭으로 가르는 도우미도 이 폭을 접힌 폭으로 안다 — 단추를 누르면 탭 셋이 보인다
      await openNavTabs(page)
      await expect(tabLinks(page)).toHaveText(['작업', '블로그', '소개'])
      for (const name of ['작업', '블로그', '소개']) await expect(page.locator('#site-nav-tabs').getByRole('link', { name, exact: true })).toBeVisible()
      // 가로 스크롤이 없다
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
    })
  })
}

test.describe(`screen scale 1.55, window ${W}px wide`, () => {
  // 짝: 경계 바로 위의 소수 폭(345.16)은 한 줄이다 — 위 접힘 시험이 「늘 접힌다」로 통과한 것이 아니다.
  test('just above the boundary the one-row block applies: no menu button and the three tabs on one row', async ({ scaledPage }) => {
    const page = await scaledPage(1.55, W)
    await openHome(page)
    const seen = await seenWidth(page)
    expect(seen).toBeGreaterThan(W)
    expect(seen).toBeLessThan(W + 1)
    expect(await appliedBlock(page)).toBe('one-row')
    await openNavTabs(page) // 넓은 쪽: 「메뉴」 단추가 숨어 있다고 단정한다
    await expect(tabLinks(page)).toHaveText(['작업', '블로그', '소개'])
    for (const name of ['작업', '블로그', '소개']) await expect(nav(page).getByRole('link', { name, exact: true })).toBeVisible()
  })
})

test.describe('open menu when the screen grows to a fractional width', () => {
  test(`opened at 320px, it stays open at a width between ${W - 1} and ${W}px and closes at ${W}px`, async ({ scaledPage }) => {
    const page = await scaledPage(1.55, 320)
    await openHome(page)
    expect(await seenWidth(page)).toBeCloseTo(320, 0)
    await menuButton(page).click()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')

    await resizeWindow(page, W - 1) // 배율 1.55에서 344.52
    const seen = await seenWidth(page)
    expect(seen).toBeGreaterThan(W - 1 + 0.1)
    expect(seen).toBeLessThan(W - 0.1)
    // 접힌 폭 안의 변화는 건드리지 않는다 — 한 줄이 되기 직전까지 열려 있다
    await page.waitForTimeout(300)
    expect(await panelOpen(page)).toBe(true)
    await expect(menuButton(page)).toBeVisible()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')

    await resizeWindow(page, W) // 345.16
    await expect.poll(() => panelOpen(page)).toBe(false)
    await expect(menuButton(page)).toBeHidden()
    expect(await appliedBlock(page)).toBe('one-row')
  })
})
