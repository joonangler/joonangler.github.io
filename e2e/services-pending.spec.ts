import { test, expect } from '@playwright/test'
import { SERVICES_PAGE, ABOUT_PAGE } from '../content/site'

// 서비스가 0건인 동안(content/services가 비어 있는 동안)의 화면. 개발 서버는 실제 content를 읽는다.
// 서비스 파일이 들어오면 이 시험은 일부러 실패한다 — 그때는 지우거나 「있음」 판으로 바꾼다.

test('the services list says it is pending and leads to contact', async ({ page }) => {
  const res = await page.goto('/services/')
  expect(res!.status()).toBe(200)
  await expect(page.locator('main h1')).toHaveText('서비스')
  await expect(page.locator('.page-band p')).toHaveText(SERVICES_PAGE.pendingLead.text)
  await expect(page.locator('main .svc-card')).toHaveCount(0)
  await expect(page.locator('main h2')).toHaveText([SERVICES_PAGE.contactLine.text])
  await expect(page.locator('main').getByRole('link', { name: '문의하기' })).toHaveAttribute('href', /^\/contact\/?$/)
})

test('the old temporary service page is gone', async ({ page }) => {
  const res = await page.goto('/services/web-app-fix/')
  expect(res!.status()).toBe(404)
  await expect(page.locator('main h1')).toHaveText('페이지를 찾을 수 없습니다')
})

test('the home draws no 맡는 일 section but keeps the services tab', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main h2', { hasText: '맡는 일' })).toHaveCount(0)
  await expect(page.locator('main h2', { hasText: '직접 만들어 운영하는 것' })).toHaveCount(1)
  await expect(page.locator('main a[href^="/services/"]')).toHaveCount(0)
  await expect(page.locator('#site-nav-tabs a[href^="/services"]')).toHaveCount(1)
})

test('the about page writes the pending take line', async ({ page }) => {
  await page.goto('/about/')
  await expect(page.locator('main', { hasText: ABOUT_PAGE.roles.takeUpcoming.body.text })).toHaveCount(1)
  await expect(page.locator('main', { hasText: ABOUT_PAGE.roles.take.body.text })).toHaveCount(0)
})
