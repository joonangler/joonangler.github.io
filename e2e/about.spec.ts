import { test, expect } from '@playwright/test'
import { lowContrast } from './helpers/contrast'

// 404 화면(app/not-found.tsx)에도 <h1>이 있다 — 응답 코드와 <h1>의 글자를 함께 본다.
// 띠가 없는 화면이라 제목은 화면에서 숨긴 h1 하나다 — 제목 구조는 지키고 띠의 문장은 화면에 없다.
test('/about/ answers 200 with one hidden h1 and no band', async ({ page }) => {
  const res = await page.goto('/about/')
  expect(res!.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('소개')
  await expect(page.getByRole('heading', { level: 1 })).toHaveClass(/\bsr-only\b/)
  await expect(page.locator('.page-band')).toHaveCount(0)
  await expect(page.locator('main', { hasText: '혼자서, AI와 함께, 어디까지' })).toHaveCount(0)
})

// 첫 화면 안의 숨김은 스크립트가 늦을 때 글자를 숨기고 휴대폰 LCP를 하이드레이션까지 민다(계획 §1-8).
for (const [w, h] of [
  [320, 568],
  [390, 844],
  [1440, 900],
] as const) {
  test.describe(`${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } })
    if (w !== 320) {
      // 이 폭에서는 「하는 일」과 「AI를 쓰는 방식」 제목이 첫 화면 안이다 — 그래서 스크롤 등장을 걸지 않는다
      for (const name of ['하는 일', 'AI를 쓰는 방식']) {
        test(`the ${name} heading starts inside the first screen`, async ({ page }) => {
          await page.goto('/about/')
          const box = (await page.getByRole('heading', { level: 2, name }).boundingBox())!
          expect(box.y).toBeLessThan(h)
        })
      }
    }
    test('nothing in the first screen waits for scroll reveal', async ({ page }) => {
      await page.goto('/about/')
      await expect(page.locator('main .reveal')).toHaveCount(2) // 0개면 아래가 공허하다 — 다루는 기술 · 연락 · 채널
      const inFirst = await page.evaluate(() =>
        [...document.querySelectorAll('main .reveal, main .rise-in')]
          .filter((el) => el.getBoundingClientRect().top < innerHeight)
          .map((el) => el.textContent),
      )
      expect(inFirst).toEqual([])
    })
  })
}

test.describe('the channel link', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test('is a 44px touch target with the site focus ring', async ({ page }) => {
    await page.goto('/about/')
    const link = page.locator('.about-channels a')
    await expect(link).toHaveCount(1) // webServer.env의 GitHub 자리 주소
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await link.focus()
    // 사이트의 초점 규칙(2px 실선)이 먹는지 — 브라우저 기본 링은 outline-style이 auto다
    expect(await link.evaluate((el) => [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineWidth])).toEqual(['solid', '2px'])
  })
})

// 대비 헬퍼는 누적 불투명도 0인 요소를 건너뛴다 — 스크립트를 꺼서 숨김이 걸리지 않은 상태로 모든 글자를 잰다.
// 내비 페이드인 도중에 재면 옅은 상태가 잡힌다 — 모션 줄이기로 연다.
test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' })
  test('nothing on the about page is below 4.5:1', async ({ page }) => {
    await page.goto('/about/')
    await expect(page.getByRole('heading', { level: 2, name: '연락 · 채널', exact: true })).toHaveCount(1) // 쪽이 다 그려졌다
    expect(await lowContrast(page)).toEqual([])
  })
})
