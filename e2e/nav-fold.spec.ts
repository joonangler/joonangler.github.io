import { test, expect, type Locator, type Page } from '@playwright/test'
import { NAV_FOLD_BELOW } from './helpers/nav'

/**
 * 내비가 접히는 경계. 이름과 탭 셋이 한 줄에 들어가는 폭(NAV_FOLD_BELOW)부터는 「메뉴」 없이 탭 셋이 바로 보이고,
 * 그보다 좁은 화면만 「메뉴」 뒤에 접힌다. 웹 글꼴이 실린 상태와 실리지 않은 상태(대체 글꼴) 둘 다에서 본다.
 */

const W = NAV_FOLD_BELOW
const FOLDED_WIDTHS = [W - 1, 320]
const OPEN_WIDTHS = [W, 360, 390, 768, 860]
const TABS = ['작업', '블로그', '소개']
const FONT_STATES = ['web', 'fallback'] as const
type FontState = (typeof FONT_STATES)[number]

const nav = (page: Page) => page.getByRole('navigation', { name: '사이트' })
const menuButton = (page: Page) => nav(page).getByRole('button', { name: '메뉴' })
const tabLinks = (page: Page) => page.locator('#site-nav-tabs a')

/** 실제로 실린 Pretendard face 수. `document.fonts.check`는 face가 하나도 등록되지 않으면 true를 내므로 쓰지 않는다. */
const loadedFaces = (page: Page) =>
  page.evaluate(() => [...document.fonts].filter((f) => f.family.includes('Pretendard') && f.status === 'loaded').length)

/** 쪽을 열고 글꼴 상태를 확정한다. 대체 글꼴은 글꼴 경로를 막고(글꼴 CSS도 함께 막힌다) 실린 face가 0임을 따로 단정한다. */
async function openHome(page: Page, width: number, fonts: FontState, height = 800) {
  await page.setViewportSize({ width, height })
  if (fonts === 'fallback') await page.route('**/fonts/pretendard/**', (route) => route.abort())
  await page.goto('/')
  await page.waitForLoadState('networkidle') // 하이드레이션 전에는 단추가 아무 일도 하지 않는다
  await page.evaluate(() => document.fonts.ready)
  if (fonts === 'web') await expect.poll(() => loadedFaces(page)).toBeGreaterThan(0)
  else expect(await loadedFaces(page)).toBe(0) // 양성 대조: 정말 대체 글꼴로 그렸다
}

interface Row {
  rows: number // 이름 · 탭 셋의 세로 가운데가 갈리는 줄의 수
  inside: boolean // 이름 · 탭 셋이 모두 내비 상자 안
  onScreen: boolean // 내비 상자가 화면 안(양옆 16px 여백 포함)
  scrollX: boolean // 쪽에 가로 스크롤이 생김
}

/** 한 줄 여부 · 상자 안 여부 · 화면 안 여부 · 가로 스크롤을 한 번에 잰다(내비의 이름 링크와 탭 셋 기준). */
async function measureRow(page: Page): Promise<Row> {
  return page.evaluate(() => {
    const navEl = document.querySelector('.site-nav')!
    const box = navEl.getBoundingClientRect()
    const parts = [navEl.querySelector('.site-nav__name')!, ...navEl.querySelectorAll('.site-nav__tab')]
    const rects = parts.map((el) => el.getBoundingClientRect())
    const centers = new Set(rects.map((r) => Math.round((r.top + r.bottom) / 2)))
    const root = document.documentElement
    return {
      rows: centers.size,
      inside: rects.every((r) => r.width > 0 && r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5),
      onScreen: box.left >= 15.5 && box.right <= innerWidth - 15.5,
      scrollX: root.scrollWidth > root.clientWidth,
    }
  })
}

/**
 * 내비 상자 바로 위 · 아래(0.5 ~ 12px 바깥)를 각 링크의 가운데 세로선에서 0.5px씩 훑어, 그 점을 내비의 링크가 받는 수(leaks)를 센다.
 * 누르는 자리 넓힘이 상자 밖으로 나가면 내비 바로 위 · 아래의 본문 누름을 가로챈다(링크의 ::after는 그 링크로 적중한다). inside는 양성 대조: 상자 안 같은 선은 링크가 받는다.
 */
async function navHitLeaks(page: Page): Promise<{ leaks: number; inside: number }> {
  return page.evaluate(() => {
    const navEl = document.querySelector('.site-nav')!
    const box = navEl.getBoundingClientRect()
    const links = [navEl.querySelector('.site-nav__name')!, ...navEl.querySelectorAll('.site-nav__tab')]
    const hitsNav = (x: number, y: number) => !!document.elementFromPoint(x, y)?.closest('.site-nav a')
    let leaks = 0
    let inside = 0
    for (const link of links) {
      const r = link.getBoundingClientRect()
      const x = r.left + r.width / 2
      for (let d = 0.5; d <= 12; d += 0.5) {
        if (box.top - d >= 0 && hitsNav(x, box.top - d)) leaks++
        if (hitsNav(x, box.bottom + d)) leaks++
      }
      for (let y = box.top + 1; y < box.bottom - 1; y += 0.5) if (hitsNav(x, y)) inside++
    }
    return { leaks, inside }
  })
}

/** 링크 위의 같은 가운데 세로선에서 위아래로 훑어 실제로 그 링크가 눌리는 높이를 잰다(보이는 상자가 아니라 누르는 자리). */
async function pressableHeight(link: Locator): Promise<number> {
  return link.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const x = r.left + r.width / 2
    const hit = (y: number) => document.elementFromPoint(x, y)?.closest('a') === el
    let top = (r.top + r.bottom) / 2
    let bottom = top
    for (let y = top; y > top - 40 && hit(y); y -= 0.25) top = y
    for (let y = bottom; y < bottom + 40 && hit(y); y += 0.25) bottom = y
    return bottom - top
  })
}

for (const fonts of FONT_STATES) {
  test.describe(`${fonts} fonts`, () => {
    for (const width of OPEN_WIDTHS) {
      test(`${width}px: no menu button, and the name and all three tabs stand on one row inside the nav box`, async ({ page }) => {
        await openHome(page, width, fonts)
        await expect(menuButton(page)).toBeHidden()
        await expect(tabLinks(page)).toHaveText(TABS)
        for (const name of TABS) await expect(nav(page).getByRole('link', { name, exact: true })).toBeVisible()
        expect(await measureRow(page)).toEqual({ rows: 1, inside: true, onScreen: true, scrollX: false })
      })
    }

    for (const width of FOLDED_WIDTHS) {
      test(`${width}px: the menu button shows and no tab is visible until it is pressed`, async ({ page }) => {
        await openHome(page, width, fonts)
        await expect(menuButton(page)).toBeVisible()
        await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false')
        // 탭이 하나라도 보이면 실패한다 — 상자 하나가 아니라 링크 셋을 각각 본다
        for (const name of TABS) await expect(page.locator('#site-nav-tabs').getByRole('link', { name, exact: true })).toBeHidden()
        await expect(page.locator('#site-nav-tabs')).toBeHidden()
        // 짝: 누르면 탭 셋이 보인다 — 위 단정이 「링크를 못 찾아서」 통과한 것이 아니다
        await menuButton(page).click()
        await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')
        for (const name of TABS) await expect(page.locator('#site-nav-tabs').getByRole('link', { name, exact: true })).toBeVisible()
      })
    }
  })
}

test.describe('the row check can tell a wrapped nav from a one-row nav', () => {
  // 맞는 정의와 틀린 정의가 다른 값을 내야 한다 — 글자를 키워 탭이 둘째 줄로 내려간 내비에서 줄 수가 1을 넘는다.
  test('with enlarged text the same measure reports more than one row', async ({ page }) => {
    await openHome(page, 360, 'web')
    expect((await measureRow(page)).rows).toBe(1)
    await page.addStyleTag({ content: '.site-nav__name, .site-nav__tab { font-size: 30px !important; }' })
    expect((await measureRow(page)).rows).toBeGreaterThan(1)
  })
})

test.describe('content wider than the box', () => {
  // 글자를 200%로 키운 화면(휴대폰의 글자 크기 설정)을 일부러 흉내 낸다 — 내용이 상자보다 넓어도 탭 셋이 화면 안에서 눌리고 가로 스크롤이 없다.
  for (const width of [W, 360]) {
    for (const fonts of FONT_STATES) {
      test(`${width}px ${fonts} fonts, text at 200%: all three tabs stay on screen, are pressable, and the page does not scroll sideways`, async ({ page }) => {
        await openHome(page, width, fonts)
        await page.addStyleTag({ content: '.site-nav__name, .site-nav__tab { font-size: 30px !important; }' })
        const row = await measureRow(page)
        expect(row.rows).toBeGreaterThan(1) // 양성 대조: 정말 한 줄을 넘겼다
        expect(row.onScreen).toBe(true)
        expect(row.inside).toBe(true)
        expect(row.scrollX).toBe(false)
        for (const name of TABS) {
          const link = nav(page).getByRole('link', { name, exact: true })
          await expect(link).toBeVisible()
          const box = (await link.boundingBox())!
          expect(box.x).toBeGreaterThanOrEqual(0)
          expect(box.x + box.width).toBeLessThanOrEqual(width)
          // 이 단정은 누르는 자리 넓힘(::after)의 증거가 아니다 — 글자를 키우면 넘친 글자 줄(약 45px) 자체가 44를 채운다. 넓힘은 아래 「pressable area」 시험이 지킨다.
          expect(await pressableHeight(link)).toBeGreaterThanOrEqual(44)
        }
        // 눌린다: 마지막 탭을 눌러 쪽이 옮겨 간다
        await nav(page).getByRole('link', { name: '소개', exact: true }).click()
        await expect(page).toHaveURL(/\/about\/$/)
      })
    }
  }
})

test.describe('pressable area of the visible tabs and the name link', () => {
  for (const width of [W, 360, 768, 860]) {
    test(`${width}px: each tab and the name link are pressable over at least 44px vertically`, async ({ page }) => {
      await openHome(page, width, 'web')
      for (const name of TABS) expect(await pressableHeight(nav(page).getByRole('link', { name, exact: true })), name).toBeGreaterThanOrEqual(44)
      expect(await pressableHeight(nav(page).getByRole('link', { name: 'Joonangler' }))).toBeGreaterThanOrEqual(44)
    })
  }
  // 글자를 키우면(휴대폰의 글자 크기 설정) 링크가 커지므로 넓힘이 내비 상자 밖으로 나가지 않아야 한다 — 고정 px 넓힘이면 상자 위 · 아래 5px쯤을 내비가 가로챈다.
  for (const width of [360, 768]) {
    test(`${width}px, text at 200%: the pressable area of the links does not reach outside the nav box`, async ({ page }) => {
      await openHome(page, width, 'web')
      expect((await navHitLeaks(page)).leaks, 'normal text').toBe(0)
      await page.addStyleTag({ content: '.site-nav__name, .site-nav__tab { font-size: 30px !important; }' })
      const { leaks, inside } = await navHitLeaks(page)
      expect(inside).toBeGreaterThan(100) // 양성 대조: 훑는 선이 정말 내비 위를 지난다
      expect(leaks).toBe(0)
    })
  }
  // 양성 대조: 누르는 자리가 무한정 넓지 않다 — 보이는 상자(40px) 위 7px 바깥은 눌리지 않는다(앞 단정이 늘 참인 것이 아니다).
  test('the pressable area stops near the tab, not far above it', async ({ page }) => {
    await openHome(page, 360, 'web')
    const tab = nav(page).getByRole('link', { name: '작업', exact: true })
    const h = await pressableHeight(tab)
    expect(h).toBeLessThan(52) // 내비 알약 높이(52px) 안에서 멈춘다
  })
})

test.describe('open menu when the screen grows', () => {
  test(`opened at 320px, it closes when the screen reaches ${W}px, and stays open one pixel below`, async ({ page }) => {
    await openHome(page, 320, 'web')
    await menuButton(page).click()
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true')
    await page.setViewportSize({ width: W - 1, height: 800 })
    // 접힌 폭 안의 변화는 건드리지 않는다 — 한 줄이 되기 직전까지 열려 있다
    await page.waitForTimeout(300)
    expect(await page.locator('#site-nav-tabs').evaluate((el) => el.matches(':popover-open'))).toBe(true)
    await page.setViewportSize({ width: W, height: 800 })
    await expect.poll(() => page.locator('#site-nav-tabs').evaluate((el) => el.matches(':popover-open'))).toBe(false)
    await expect(menuButton(page)).toBeHidden()
    expect(await measureRow(page)).toEqual({ rows: 1, inside: true, onScreen: true, scrollX: false })
  })
})
