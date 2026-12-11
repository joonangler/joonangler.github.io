import { test, expect } from '@playwright/test'

test('html gets the js class when scripts run', async ({ page }) => {
  await page.goto('/')
  expect(await page.locator('html').getAttribute('class')).toContain('js')
})

test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false })

  test('html has no js class', async ({ page }) => {
    await page.goto('/')
    expect((await page.locator('html').getAttribute('class')) ?? '').not.toContain('js')
  })
})

// 올림 효과는 마우스처럼 올릴 수 있는 기기에서만 건다. 닿지 않는 tap({ trial })이 아니라 hover()로 :hover를 건 뒤 잰다.
const tabBackground = (page: import('@playwright/test').Page) =>
  page
    .locator('.site-nav__tab:not([aria-current])')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor)

test.describe('hover lift on a fine pointer', () => {
  // 터치 기기 흉내(iPhone 프로젝트)는 마우스 올림이 없어 아래 단정이 성립하지 않는다 — 이 묶음은 마우스가 있는 문맥으로 고정한다.
  // 좁은 폭에 마우스를 쓰는 창은 실제로 있다. 터치 쪽 단정은 아래 「hover lift on touch」가 같은 프로젝트에서 그대로 지킨다.
  test.use({ hasTouch: false, isMobile: false })

  test('the tab background rises on hover with a mouse', async ({ page }) => {
    await page.goto('/')
    const matches = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)
    expect(matches).toBe(true)
    // 좁은 화면(860px 이하)에서는 탭이 「메뉴」 뒤에 접혀 있다(설계 §4) — 마우스로도 먼저 펼친다.
    const menu = page.getByRole('navigation', { name: '사이트' }).getByRole('button', { name: '메뉴' })
    if (await menu.isVisible()) {
      await page.waitForLoadState('networkidle') // 하이드레이션 전에 누르면 단추가 아무 일도 하지 않는다
      await menu.click()
      await expect(menu).toHaveAttribute('aria-expanded', 'true')
    }
    const before = await tabBackground(page)
    await page.locator('.site-nav__tab:not([aria-current])').first().hover()
    await expect.poll(() => tabBackground(page)).not.toBe(before)
  })
})

test.describe('hover lift on touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1000, height: 800 } })

  test('hover() does not raise the tab background on a touch device', async ({ page }) => {
    await page.goto('/')
    const matches = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)
    expect(matches).toBe(false)
    const before = await tabBackground(page)
    await page.locator('.site-nav__tab:not([aria-current])').first().hover()
    await page.waitForTimeout(400) // 색 전환 150ms를 지난 뒤
    expect(await tabBackground(page)).toBe(before)
  })
})
