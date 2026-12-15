import { test, expect } from '@playwright/test'

// 소개 화면의 메일 주소(연락 · 채널 구역) — 운영 빌드는 .env.production의 주소를 굽는다(개발 서버는 자리 주소를 받는다).
// 그래서 운영 빌드(E2E_STATIC=1)에서만 뜻이 있다: `npm run test:e2e:static`.
// 주소 값은 시험에 적지 않는다 — 「메일 꼴이고 자리 주소가 아니다」와 「복사한 글자가 화면 글자와 같다」만 단정한다.
// 실패 메시지에 주소가 찍히지 않도록 단정은 참/거짓으로만 한다.
test.skip(!process.env.E2E_STATIC, '운영 빌드(E2E_STATIC=1)에서만 의미가 있다')

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PLACEHOLDER = /[@.]example\.(com|org|net)$|^(someone|your\.email|name|user)@/i

test('the about page shows a real address, links it, and the copy button copies the same text', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/about/')
  await page.waitForLoadState('networkidle') // 하이드레이션 전에 누르면 복사 단추가 아무 일도 하지 않는다

  const address = page.locator('main .email-copy__address')
  await expect(address).toHaveCount(1)
  const shown = (await address.innerText()).trim()
  const href = await address.getAttribute('href')

  expect(MAIL.test(shown), 'the shown text is mail-shaped').toBe(true)
  expect(PLACEHOLDER.test(shown), 'the shown text is not a placeholder').toBe(false)
  expect(href === `mailto:${shown}`, 'the link points at the shown text').toBe(true)

  await expect(page.getByRole('button', { name: '복사' })).toHaveCount(1)
  await page.getByRole('button', { name: '복사' }).click()
  await expect(page.locator('main .email-copy__status')).toHaveText('복사했습니다')
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied === shown, 'the copied text equals the shown text').toBe(true)
})
