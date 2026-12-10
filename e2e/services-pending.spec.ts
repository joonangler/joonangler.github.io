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

// 「준비 중」 쪽은 띠 아래가 문의 한 줄뿐이라 제목과 단추가 첫 화면 안이다. 스크롤 등장을 걸면 하이드레이션 전(js 클래스는 인라인 스크립트가 먼저 단다)과
// 관찰자가 열어 주기 전까지 제목이 잘리고 단추 줄이 투명하다. 관찰자가 끝내 오지 않는 쪽으로 고정해 그 상태를 결정적으로 잰다.
// (번들을 막는 방법은 쓰지 않는다 — 개발 서버는 스타일도 번들로 실어 막으면 스타일이 없어 공허하게 통과한다.)
test('the contact line is readable before any scroll reveal on the pending services page', async ({ page }) => {
  await page.addInitScript(() => {
    class NeverFires {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
    ;(window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = NeverFires
  })
  await page.goto('/services/')
  await expect(page.locator('html')).toHaveClass(/\bjs\b/)
  const title = page.locator('main .contact-line h2')
  await expect(title).toHaveText(SERVICES_PAGE.contactLine.text)
  expect(await title.evaluate((el) => getComputedStyle(el).clipPath)).toBe('none')
  const opacity = await page.locator('main .contact-line .btn').evaluate((el) => {
    let o = 1
    for (let n: HTMLElement | null = el as HTMLElement; n && n !== document.body; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity)
    return o
  })
  expect(opacity).toBe(1)
})

// 위 시험의 짝 — 같은 고정에서 서비스가 있을 때의 문의 한 줄처럼 등장이 걸린 제목은 잘려 있다. 이 짝이 있어야 위 시험이
// 「관찰자를 막아도 아무것도 안 잘리는 화면」으로 공허하게 통과하지 않는다(about의 아직 안 본 제목, 같은 방법).
test('without the observer an unseen about title waits clipped (pair of the contact line check)', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
  })
  await page.goto('/about/')
  const last = page.getByRole('heading', { level: 2, name: '채널' })
  await expect(last).toHaveCount(1)
  expect(await last.evaluate((n) => getComputedStyle(n).clipPath)).toBe('inset(0px 0px 100%)')
})
