import { test, expect } from '@playwright/test'
import { lowContrast } from './helpers/contrast'

// 새 주소가 404 화면이 아니라 제 쪽인지. 404 화면(app/not-found.tsx)에도 <h1>이 있어서
// widths·no-js 시험만으로는 쪽이 없어도 통과한다 — 응답 코드와 <h1> 글자를 단정한다.
const ROUTES: [string, string][] = [
  ['/work/', '작업'],
  ['/work/ondobeach/', '온도비치'],
  ['/work/homepage/', '이 홈페이지'],
]
for (const [path, h1] of ROUTES) {
  test(`${path} answers 200 with its own h1`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res!.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1)
  })
}

// 실제 content/work. 작업의 수에 기대지 않는다 — 목록의 카드를 따라 모든 사례의 모든 캡처를 잰다(Task 6이 작업을 더해도 같은 시험이 지킨다).
// 로더는 캡처 파일이 있는지·크기가 맞는지 보지 않는다(CI는 e2e를 돌리지 않는다) — 이 시험이 로컬에서 그것을 맡는다.
test('every shot of every work has its real size and is drawn undistorted', async ({ page }) => {
  await page.goto('/work/')
  const hrefs = await page.locator('a.work-card').evaluateAll((els) => els.map((a) => a.getAttribute('href')!))
  expect(hrefs.length).toBeGreaterThan(0) // 0개면 아래 반복이 아무것도 안 보고 통과한다
  for (const href of hrefs) {
    await page.goto(href)
    const imgs = page.locator('main figure img')
    expect(await imgs.count(), `${href}의 캡처`).toBeGreaterThan(0)
    if (href === '/work/ondobeach/') await expect(imgs).toHaveCount(4) // 온도비치의 shots 넷
    for (const img of await imgs.all()) {
      await img.scrollIntoViewIfNeeded()
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
      const [nw, nh, w, h] = await img.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight, Number(el.getAttribute('width')), Number(el.getAttribute('height'))])
      expect([nw, nh]).toEqual([w, h])
      const box = (await img.boundingBox())!
      expect(box.width / box.height).toBeCloseTo(nw / nh, 1) // CSS가 그림을 일그러뜨리지 않는다
    }
  }
})

test('the address link is a 44px touch target and shows the site focus ring', async ({ page }) => {
  await page.goto('/work/ondobeach/')
  const link = page.locator('a.work-link')
  await expect(link).toHaveCount(1)
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await link.focus()
  // 사이트의 초점 규칙(2px 실선)이 먹는지 — 브라우저 기본 링은 outline-style이 auto라 가려진다
  expect(await link.evaluate((el) => [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineWidth])).toEqual(['solid', '2px'])
})

for (const width of [320, 1440]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })
    test('the phone shot stays phone-sized', async ({ page }) => {
      await page.goto('/work/ondobeach/')
      const tall = page.locator('.work-shot--tall img')
      await expect(tall).toHaveCount(1)
      const box = await tall.boundingBox()
      expect(box!.width).toBeLessThanOrEqual(Math.min(320, width - 40))
    })
  })
}

// 대비 헬퍼는 누적 불투명도 0인 요소를 건너뛴다 — 드러남 효과(구역 제목, 「화면」의 그림)가 스크롤 전에는 0이라 빠진다.
// 스크립트를 끈 상태에서는 숨김이 걸리지 않으므로(숨김은 .js 아래에서만) 모든 글자가 재어진다.
// 내비의 페이드인(site-fade 500ms) 도중에 재면 옅은 상태가 잡힌다 — blog-contrast처럼 모션 줄이기로 연다.
test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' })
  test('nothing on the work pages is below 4.5:1', async ({ page }) => {
    for (const p of ['/work/', '/work/ondobeach/', '/work/homepage/']) {
      await page.goto(p)
      await expect(page.getByRole('heading', { level: 2, name: '맡은 범위' })).toHaveCount(p === '/work/' ? 0 : 1)
      expect(await lowContrast(page)).toEqual([])
    }
  })
})
