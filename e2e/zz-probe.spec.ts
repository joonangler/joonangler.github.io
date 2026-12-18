import { test } from '@playwright/test'

// 진단용(버림): 대체 글꼴 · 웹 글꼴 상태에서 내비 상자의 내용 폭(넓은 화면에서 width: max-content)을 찍는다.
for (const fonts of ['web', 'fallback']) {
  test(`probe ${fonts}`, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 800 })
    if (fonts === 'fallback') await page.route('**/fonts/pretendard/**', (route) => route.abort())
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts.ready)
    const r = await page.evaluate(() => {
      const nav = document.querySelector('.site-nav')!.getBoundingClientRect()
      const name = document.querySelector('.site-nav__name')!
      return { navWidth: nav.width, navHeight: nav.height, fontFamily: getComputedStyle(name).fontFamily }
    })
    console.log(`PROBE ${fonts} ${JSON.stringify(r)}`)
  })
}
