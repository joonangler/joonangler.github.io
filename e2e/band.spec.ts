import { test, expect } from '@playwright/test'

// 움직이는 점 배경에는 멈춤 단추가 없다(사용자 지시). 점 무리가 그려지는 화면마다 — 홈 첫 화면, 문의·작업 사례의 띠 —
// 캔버스는 있고 단추는 없다. 양성 대조: 캔버스가 실제로 있어야 「단추 0개」가 빈 화면이라서가 아니다.
// 「동작 줄이기」 설정을 따르는 일(motion.spec)과 화면 밖 · 탭이 가려졌을 때 멈추는 일(DotField 단위 시험)은 그대로다.
const WITH_DOTS = ['/', '/contact/', '/work/ondobeach/', '/work/homepage/']
const WITHOUT_DOTS = ['/work/', '/about/', '/services/'] // 띠를 없앤 화면은 점 배경도 없다

for (const width of [320, 390, 768, 1024, 1440]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })
    for (const path of WITH_DOTS) {
      test(`${path}: dots are drawn and there is no pause button`, async ({ page }) => {
        await page.goto(path)
        await expect(page.locator('canvas[aria-hidden="true"]')).toHaveCount(1)
        await expect(page.locator('.dot-pause')).toHaveCount(0)
        await expect(page.getByRole('button', { name: /배경|멈춤|재생/ })).toHaveCount(0)
        await expect(page.locator('main [aria-pressed]')).toHaveCount(0)
      })
    }
    for (const path of WITHOUT_DOTS) {
      test(`${path}: no band, so no dots and no pause button`, async ({ page }) => {
        await page.goto(path)
        await expect(page.locator('main h1')).toHaveCount(1) // 쪽이 그려졌다
        await expect(page.locator('canvas')).toHaveCount(0)
        await expect(page.getByRole('button', { name: /배경|멈춤|재생/ })).toHaveCount(0)
      })
    }
  })
}
