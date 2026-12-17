import { test, expect } from '@playwright/test'

// 소개 프로필 띠의 「이메일」 — 운영 빌드는 .env.production의 주소를 굽는다(개발 서버는 자리 주소를 받는다).
// 그래서 운영 빌드(E2E_STATIC=1)에서만 뜻이 있다: `npm run test:e2e:static`.
// 주소 값은 시험에 적지 않는다 — 「메일 꼴이고 자리 주소가 아니다」, 「화면 글에 주소가 없다」만 단정한다.
// 실패 메시지에 주소가 찍히지 않도록 단정은 참/거짓으로만 한다.
test.skip(!process.env.E2E_STATIC, '운영 빌드(E2E_STATIC=1)에서만 의미가 있다')

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PLACEHOLDER = /[@.]example\.(com|org|net)$|^(someone|your\.email|name|user)@/i

test('the about page links a real address behind the word 이메일, with no address text and no copy button', async ({ page }) => {
  await page.goto('/about/')
  await page.waitForLoadState('networkidle')

  const link = page.locator('main .about-links a[href^="mailto:"]')
  await expect(link).toHaveCount(1)
  await expect(link).toHaveText('이메일')
  const address = (await link.getAttribute('href'))!.replace(/^mailto:/, '')
  expect(MAIL.test(address), 'the link address is mail-shaped (no subject or body)').toBe(true)
  expect(PLACEHOLDER.test(address), 'the link address is not a placeholder').toBe(false)
  expect((await page.locator('main').innerText()).includes(address), 'the address is not shown as text').toBe(false)
  await expect(page.locator('main button')).toHaveCount(0)
})
