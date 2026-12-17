import { test, expect } from '@playwright/test'

// 탭 셋(작업·블로그·소개). 넓은 화면(861px 이상)에서는 한 줄이다. 한 줄이 들어가는 345px부터는 좁은 폭도 같고, 그보다 좁은 화면만 「메뉴」로 펼친다(nav-fold.spec).
for (const w of [861, 1024, 1440]) {
  test(`${w}px: the three tabs stand on one row inside the screen`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 800 })
    await page.goto('/')
    const tabs = page.locator('#site-nav-tabs a')
    await expect(tabs).toHaveCount(3)
    await expect(tabs).toHaveText(['작업', '블로그', '소개'])
    const boxes = await tabs.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [r.top, r.right]))
    expect(new Set(boxes.map(([t]) => Math.round(t))).size).toBe(1)
    expect(Math.max(...boxes.map(([, r]) => r))).toBeLessThanOrEqual(w - 16)
  })
}

test('320×568: the open menu fits in the screen and leads to /about/', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.waitForLoadState('networkidle') // 하이드레이션 전에 누르면 단추가 아무 일도 하지 않는다
  await page.getByRole('navigation', { name: '사이트' }).getByRole('button', { name: '메뉴' }).click()
  const panel = page.locator('#site-nav-tabs')
  await expect(panel.getByRole('link')).toHaveCount(3)
  const box = (await panel.boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(568)
  await panel.getByRole('link', { name: '소개', exact: true }).click()
  await expect(page).toHaveURL(/\/about\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('소개')
})

test('the footer links to /about/', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('footer').getByRole('link', { name: '소개', exact: true })).toHaveAttribute('href', /^\/about\/?$/)
})
