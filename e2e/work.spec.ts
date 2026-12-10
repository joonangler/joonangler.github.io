import { test, expect } from '@playwright/test'

// 새 주소가 404 화면이 아니라 제 쪽인지. 404 화면(app/not-found.tsx)에도 <h1>이 있어서
// widths·no-js 시험만으로는 쪽이 없어도 통과한다 — 응답 코드와 <h1> 글자를 단정한다.
const ROUTES: [string, string][] = [['/work/', '작업']]
for (const [path, h1] of ROUTES) {
  test(`${path} answers 200 with its own h1`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res!.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1)
  })
}
