import { test, expect } from '@playwright/test'

test.describe('mouse', () => {
  // 터치 기기 흉내(iPhone 프로젝트)는 마우스 올림이 없어 이 단정이 성립하지 않는다 — 마우스가 있는 문맥으로 고정한다.
  // 터치 쪽 단정은 아래 「touch」가 같은 프로젝트에서 그대로 지킨다.
  test.use({ hasTouch: false, isMobile: false })

  test('a fine pointer raises the card ring', async ({ page }) => {
    await page.goto('/')
    const card = page.getByRole('link', { name: /온도비치/ })
    await card.scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)).toBe(true)
    const before = await card.evaluate((el) => getComputedStyle(el).boxShadow)
    await card.hover()
    await page.waitForTimeout(250)
    expect(await card.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe(before)
  })
})

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 393, height: 851 } })

  test('a coarse pointer gets no hover ring', async ({ page }) => {
    await page.goto('/')
    const card = page.getByRole('link', { name: /온도비치/ })
    await card.scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)).toBe(false)
    const before = await card.evaluate((el) => getComputedStyle(el).boxShadow)
    await card.hover() // :hover는 걸리지만 미디어 조건이 막아야 한다
    await page.waitForTimeout(250)
    expect(await card.evaluate((el) => getComputedStyle(el).boxShadow)).toBe(before)
  })
})
