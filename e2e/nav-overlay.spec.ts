import { test, expect, type Page, type Route } from '@playwright/test'
import { BLOG_PAGES } from './helpers/blog-pages'
import { NAV_FOLD_BELOW } from './helpers/nav'

/**
 * 접히는 폭(NAV_FOLD_BELOW 아래)에서 내비의 탭 상자가 본문을 덮지 않는다 — 스크립트가 꺼져 있을 때와 화면 코드가 늦게 설 때.
 * 접고 여는 일은 「메뉴」 단추의 popovertarget이 스크립트 없이 한다.
 * 운영 빌드(`npm run test:e2e:static`)에서도 도는 시험이다 — 개발 서버와 운영 정적 HTML이 같은 결과를 내야 한다.
 */

const PATHS = [...new Set(['/', '/work/', '/work/ondobeach/', '/work/homepage/', '/about/', '/posts/', ...BLOG_PAGES])]
const ALL_WIDTHS = [320, NAV_FOLD_BELOW - 1, NAV_FOLD_BELOW, 390, 768, 1024, 1440]
const FOLDED_WIDTHS = [320, NAV_FOLD_BELOW - 1] // 한 줄이 안 되어 「메뉴」 뒤로 접히는 폭
const OPEN_WIDTHS = [NAV_FOLD_BELOW, 390, 768, 860] // 한 줄 내비가 바로 보이는 좁은 폭
const TABS = ['작업', '블로그', '소개']
const GUARD_MS = 3000 // lib/js-guard.ts
const BUNDLES = /\/_next\/static\/.*\.js(\?.*)?$/

const tabs = (page: Page) => page.locator('#site-nav-tabs')
const menuButton = (page: Page) => page.getByRole('navigation', { name: '사이트' }).getByRole('button', { name: '메뉴' })

/**
 * 본문에서 처음 보이는 것의 상자. 띠 없는 화면(작업 · 소개)의 제목은 화면에서 숨긴 1px h1이라
 * 제목만 재면 아무 내비 상자와도 겹치지 않아 공허하게 통과한다 — 가로세로 4px 넘는 첫 제목·문단·그림·링크·항목·단추를 잰다.
 * (page.evaluate에 그대로 넘기는 함수라 바깥 값을 쓰지 않는다.)
 */
function firstBodyBox() {
  for (const el of document.querySelectorAll('main h1, main h2, main h3, main p, main img, main a, main li, main button')) {
    const r = el.getBoundingClientRect()
    if (r.width > 4 && r.height > 4) return { tag: el.tagName.toLowerCase(), left: r.left, right: r.right, top: r.top, bottom: r.bottom }
  }
  return null
}

/** 본문 첫 보이는 것의 상자와 겹치는 내비 상자(이름·단추·탭 상자·탭)의 목록. 크기가 0인 상자는 겹침이 아니다. */
async function navBoxesOverFirstHeading(page: Page) {
  const h = await page.evaluate(firstBodyBox)
  if (!h) return { error: '본문에 보이는 것이 없다', over: [] as string[], navBoxes: 0 }
  return page.evaluate((h) => {
    const boxes = [...document.querySelectorAll<HTMLElement>('.site-nav, .site-nav *')]
      .map((el) => ({ name: `${el.tagName.toLowerCase()}.${el.className}`, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0)
    const over = boxes
      .filter(({ r }) => r.left < h.right && r.right > h.left && r.top < h.bottom && r.bottom > h.top)
      .map(({ name, r }) => `${name} ${Math.round(r.top)}–${Math.round(r.bottom)}`)
    return { error: '', over, navBoxes: boxes.length }
  }, h)
}

async function expectNoOverlap(page: Page) {
  const { error, over, navBoxes } = await navBoxesOverFirstHeading(page)
  expect(error).toBe('')
  expect(navBoxes).toBeGreaterThanOrEqual(2) // 양성 대조: 내비 상자를 실제로 쟀다(이름·단추 또는 탭)
  expect(over).toEqual([])
}

async function expectThreeTabsAfterOpening(page: Page) {
  await menuButton(page).click()
  await expect(tabs(page)).toBeVisible()
  await expect(tabs(page).getByRole('link')).toHaveCount(TABS.length) // 탭이 셋보다 많거나 적으면 실패한다
  for (const name of TABS) {
    await expect(tabs(page).getByRole('link', { name, exact: true })).toBeVisible()
  }
}

test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false })
  for (const width of ALL_WIDTHS) {
    for (const path of PATHS) {
      test(`${width}px ${path}: the first visible content is not covered by any nav box`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto(path)
        await expectNoOverlap(page)
      })
    }
  }

  test('320px: the menu button opens the tabs and all three are reachable', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 })
    await page.goto('/')
    await expect(tabs(page)).toBeHidden()
    await expectThreeTabsAfterOpening(page)
    await menuButton(page).click() // 단추로 다시 닫힌다
    await expect(tabs(page)).toBeHidden()
  })
})

test.describe('menu button and tab box, without javascript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } })

  test('keyboard: Enter opens, Tab reaches the first tab, Escape closes and returns focus to the button', async ({ page, browserName }) => {
    await page.goto('/')
    await menuButton(page).focus()
    await page.keyboard.press('Enter')
    await expect(tabs(page)).toBeVisible()
    // Safari는 기본 설정에서 Tab이 링크를 건너뛴다(Option+Tab이 링크로 간다) — 브라우저 기본 동작이다. WebKit에서는 Alt+Tab으로 같은 이동을 한다.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    await expect(tabs(page).getByRole('link', { name: '작업', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(tabs(page)).toBeHidden()
    await expect(menuButton(page)).toBeFocused()
  })

  test('the menu button is pressable over at least 44px, and the open box sits 8px under the pill', async ({ page }) => {
    await page.goto('/')
    // 보이는 단추는 40px이고 ::after가 위아래로 2px씩 눌리는 자리를 넓힌다 — 그 자리를 실제로 눌러 본다
    const hit = await menuButton(page).evaluate((btn) => {
      const r = btn.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const at = (y: number) => document.elementFromPoint(cx, y)?.closest('button') === btn
      return { above: at(r.top - 1.5), below: at(r.bottom + 1.5), farAbove: at(r.top - 3), height: r.height }
    })
    expect(hit.height + 4).toBeGreaterThanOrEqual(44)
    expect(hit.above && hit.below).toBe(true)
    expect(hit.farAbove).toBe(false) // 양성 대조: 눌리는 자리가 무한정 넓지 않다
    await menuButton(page).click()
    const gap = await page.evaluate(() => {
      const nav = document.querySelector('.site-nav')!.getBoundingClientRect()
      const box = document.getElementById('site-nav-tabs')!.getBoundingClientRect()
      return { gap: box.top - nav.bottom, left: box.left - nav.left, right: nav.right - box.right }
    })
    expect(gap).toEqual({ gap: 8, left: 0, right: 0 })
  })
})

test.describe('late hydration (bundles held past the guard)', () => {
  /** 번들 요청을 붙잡아 두었다가 release()로 놓아 준다. 놓은 뒤의 요청은 그대로 통과. */
  async function holdBundles(page: Page) {
    const held: Route[] = []
    let released = false
    await page.route(BUNDLES, (route) => (released ? route.continue() : void held.push(route)))
    return async () => {
      released = true
      await Promise.all(held.map((r) => r.continue()))
    }
  }
  /** 안전 장치가 js 클래스를 뗀 뒤 — 화면 코드는 아직 안 섰다. */
  async function waitUntilGuardFired(page: Page) {
    await page.waitForFunction(() => !document.documentElement.classList.contains('js'), undefined, {
      timeout: GUARD_MS + 3000,
      // 기본(rAF) 폴링은 WebKit에서 그릴 것이 없는 쪽(소개 · 블로그)이면 돌지 않아 시한을 넘긴다 — 시간 간격으로 본다. 제품의 3초는 그대로다.
      polling: 100,
    })
    expect(await page.evaluate(() => (window as unknown as { __hydrated?: boolean }).__hydrated)).toBeFalsy()
  }

  for (const width of FOLDED_WIDTHS) {
    for (const path of PATHS) {
      test(`${width}px ${path}: after the guard fired the first visible content is not covered by any nav box`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        const release = await holdBundles(page)
        await page.goto(path, { waitUntil: 'domcontentloaded' })
        await waitUntilGuardFired(page)
        await expectNoOverlap(page)
        await release()
      })
    }
  }

  test('320px: folded, opens by the button, and still works the same once the code arrives', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 })
    const release = await holdBundles(page)
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await waitUntilGuardFired(page)
    await expect(tabs(page)).toBeHidden()
    await expectThreeTabsAfterOpening(page)
    await menuButton(page).click()
    await expect(tabs(page)).toBeHidden()

    await release()
    await page.waitForFunction(() => (window as unknown as { __hydrated?: boolean }).__hydrated === true)
    // 늦게 선 뒤에도 접혀 있고, 누르면 열리며, 탭을 눌러 옮겨 가면 닫혀 있다
    await expect(tabs(page)).toBeHidden()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
    await menuButton(page).click()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')
    await expect(tabs(page)).toBeVisible()
    await tabs(page).getByRole('link', { name: '소개', exact: true }).click()
    await expect(page).toHaveURL(/\/about\/$/)
    await expect(tabs(page)).toBeHidden()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
  })
})

test.describe('browser that does not know popover', () => {
  test.use({ javaScriptEnabled: false })

  // 이 환경에는 popover를 끄는 방법이 없다 — 스타일시트의 `:popover-open`을 없는 선택자로 바꿔 내려 보내면
  // `@supports selector(:popover-open)`가 거짓이 되어, 모르는 브라우저와 같은 CSS 경로를 탄다.
  const withoutPopoverSupport = (page: Page) =>
    page.route(/\/_next\/static\/.*\.css(\?.*)?$/, async (route) => {
      const res = await route.fetch()
      const css = await res.text()
      expect(css).toContain(':popover-open') // 양성 대조: 바꿀 자리가 실제로 있었다
      await route.fulfill({ response: res, body: css.replaceAll(':popover-open', ':no-such-pseudo-class') })
    })

  for (const width of FOLDED_WIDTHS) {
    for (const path of PATHS) {
      test(`${width}px ${path}: the nav sits in the flow and the first visible content is not covered`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await withoutPopoverSupport(page)
        await page.goto(path)
        await expectNoOverlap(page)
      })
    }
  }

  // 한 줄이 들어가는 폭부터는 popover를 모르는 브라우저도 넓은 화면과 같은 떠 있는 한 줄 내비를 받는다 — 「메뉴」 단추 없이 탭 셋이 바로 보이고 본문을 덮지 않는다.
  for (const width of OPEN_WIDTHS) {
    for (const path of ['/', '/work/', '/about/', '/posts/']) {
      test(`${width}px ${path}: the one-row nav floats with all three tabs showing and covers nothing`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await withoutPopoverSupport(page)
        await page.goto(path)
        await expect(menuButton(page)).toBeHidden()
        for (const name of TABS) await expect(tabs(page).getByRole('link', { name, exact: true })).toBeVisible()
        expect(await page.locator('.site-nav').evaluate((el) => getComputedStyle(el).position)).toBe('fixed')
        await expectNoOverlap(page)
      })
    }
  }

  test('320px: all three tabs show without any button, pushing the content down instead of floating over it', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 })
    await withoutPopoverSupport(page)
    await page.goto('/about/')
    await expect(menuButton(page)).toBeHidden() // 눌러도 아무 일이 없는 단추는 보이지 않는다
    for (const name of TABS) {
      await expect(tabs(page).getByRole('link', { name, exact: true })).toBeVisible()
    }
    expect(await page.locator('.site-nav').evaluate((el) => getComputedStyle(el).position)).not.toBe('fixed')
    const navBottom = await page.evaluate(() => document.querySelector('.site-nav')!.getBoundingClientRect().bottom)
    const first = await page.evaluate(firstBodyBox)
    expect(first).not.toBeNull()
    expect(first!.top).toBeGreaterThanOrEqual(navBottom)
  })
})

test.describe('with javascript', () => {
  test.use({ viewport: { width: 320, height: 844 } })

  // 처음 그릴 때 탭이 펼쳐졌다 접히는 깜빡임: 문서가 시작될 때부터 매 프레임 탭 상자의 크기를 잰다.
  test('the tab box is never painted open on the first load', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __navFrames: number; __navOpenFrames: number; __navSeen: boolean }
      w.__navFrames = 0
      w.__navOpenFrames = 0
      w.__navSeen = false
      const tick = () => {
        const el = document.getElementById('site-nav-tabs')
        if (el) {
          w.__navSeen = true
          w.__navFrames++
          const r = el.getBoundingClientRect()
          if (r.width > 0 && r.height > 0) w.__navOpenFrames++
        }
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)
    const { frames, open, seen } = await page.evaluate(() => {
      const w = window as unknown as { __navFrames: number; __navOpenFrames: number; __navSeen: boolean }
      return { frames: w.__navFrames, open: w.__navOpenFrames, seen: w.__navSeen }
    })
    expect(seen).toBe(true) // 양성 대조: 탭 상자를 실제로 쟀다
    expect(frames).toBeGreaterThan(5)
    expect(open).toBe(0)
  })

  // 좁은 화면에서 열어 둔 채 폭이 넓어지면(휴대폰 가로 전환) 열린 popover는 최상층 absolute로 뷰포트 모서리에 떨어진다 — 닫아야 한다.
  test('an open menu is closed when the screen grows past the narrow layout, and the tabs are back on the nav row', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await menuButton(page).click()
    await expect(tabs(page)).toBeVisible()
    await page.setViewportSize({ width: 1100, height: 800 })
    await expect.poll(() => tabs(page).evaluate((el) => el.matches(':popover-open'))).toBe(false)
    const rows = await page.evaluate(() => {
      const nav = document.querySelector('.site-nav')!.getBoundingClientRect()
      const links = [...document.querySelectorAll('#site-nav-tabs a')].map((a) => a.getBoundingClientRect())
      return { inside: links.every((r) => r.top >= nav.top && r.bottom <= nav.bottom && r.left >= nav.left && r.right <= nav.right), n: links.length }
    })
    expect(rows).toEqual({ inside: true, n: 3 })
  })

  test('opening the menu and following a tab leaves it closed on the next screen', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle') // 하이드레이션 전에는 탭을 눌러도 닫는 코드가 없다
    await menuButton(page).click()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')
    await tabs(page).getByRole('link', { name: '작업', exact: true }).click()
    await expect(page).toHaveURL(/\/work\/$/)
    await expect(tabs(page)).toBeHidden()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
  })
})
