import { test, expect } from '@playwright/test'

// 서비스가 0건인 동안(content/services가 비어 있는 동안)의 화면. 개발 서버는 실제 content를 읽는다.
// 서비스 파일이 들어오면 이 시험은 일부러 실패한다 — 그때는 지우거나 「있음」 판으로 바꾼다.

// 띠 없이 제목 · 한 문장 · 문의 한 줄이 글로만 선다. 문장은 사용자 답의 글자 그대로 적는다(문안 객체를 읽으면 객체가 틀려도 통과한다).
test('the services page says it is pending in plain text, with no button and no link', async ({ page }) => {
  const res = await page.goto('/services/')
  expect(res!.status()).toBe(200)
  await expect(page.locator('main h1')).toHaveCount(1)
  await expect(page.locator('main h1')).toHaveText('서비스')
  await expect(page.locator('main h1')).toBeVisible()
  await expect(page.locator('main')).toContainText('서비스를 준비하고 있습니다.')
  await expect(page.locator('main')).toContainText('궁금한 것은 문의로 알려 주세요')
  await expect(page.locator('.page-band')).toHaveCount(0)
  await expect(page.locator('main .svc-card')).toHaveCount(0)
  await expect(page.locator('main h2')).toHaveCount(0)
  // 양성 대조: 같은 main 안에 글이 있다 → 단추와 링크가 0개라는 것이 빈 화면이라서가 아니다
  expect((await page.locator('main').innerText()).length).toBeGreaterThan(20)
  await expect(page.locator('main a, main button')).toHaveCount(0)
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

// 서비스가 0건이어도 소개는 「일을 맡습니다」 한 문장이다(사용자 답). 「맡으려 합니다」 판은 없다.
test('the about page writes the one take sentence even with no service', async ({ page }) => {
  await page.goto('/about/')
  await expect(page.locator('.about-roles > li').nth(1)).toHaveText(
    '일을 맡습니다. 홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.',
  )
  await expect(page.locator('main', { hasText: '맡으려 합니다' })).toHaveCount(0)
})

// 「준비 중」 화면은 첫 화면 전체가 글 세 줄이다. 스크롤 등장을 걸면 하이드레이션 전(js 클래스는 인라인 스크립트가 먼저 단다)과
// 관찰자가 열어 주기 전까지 글이 잘려 있다. 관찰자가 끝내 오지 않는 쪽으로 고정해 그 상태를 결정적으로 잰다.
// (번들을 막는 방법은 쓰지 않는다 — 개발 서버는 스타일도 번들로 실어 막으면 스타일이 없어 공허하게 통과한다.)
test('the pending services text is readable before any scroll reveal', async ({ page }) => {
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
  for (const sel of ['main h1', 'main .services-pending__lead', 'main .services-pending__contact']) {
    const el = page.locator(sel)
    await expect(el).toHaveCount(1)
    expect(await el.evaluate((n) => getComputedStyle(n).clipPath), sel).toBe('none')
    const opacity = await el.evaluate((n) => {
      let o = 1
      for (let x: HTMLElement | null = n as HTMLElement; x && x !== document.body; x = x.parentElement) o *= parseFloat(getComputedStyle(x).opacity)
      return o
    })
    expect(opacity, sel).toBe(1)
  }
})

// 위 시험의 짝 — 같은 고정에서 등장이 걸린 제목(소개의 아직 안 본 제목)은 잘려 있다. 이 짝이 있어야 위 시험이
// 「관찰자를 막아도 아무것도 안 잘리는 화면」으로 공허하게 통과하지 않는다(about의 아직 안 본 제목, 같은 방법).
test('without the observer an unseen about title waits clipped (pair of the pending text check)', async ({ page }) => {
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
