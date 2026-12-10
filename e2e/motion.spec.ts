import { test, expect } from '@playwright/test'

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('words only fade and the canvas stands still', async ({ page }) => {
    await page.goto('/')
    expect(await page.locator('.hero-word').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('fade')
    await page.waitForTimeout(800)
    const a = await page.locator('canvas').first().screenshot()
    await page.waitForTimeout(1000)
    const b = await page.locator('canvas').first().screenshot()
    expect(a.equals(b)).toBe(true)
  })

  test('the work list band canvas stands still', async ({ page }) => {
    await page.goto('/work/')
    await page.waitForTimeout(800)
    const a = await page.locator('canvas').first().screenshot()
    await page.waitForTimeout(1000)
    const b = await page.locator('canvas').first().screenshot()
    expect(a.equals(b)).toBe(true)
  })

  // 스크롤 등장은 움직임 없이 또렷해지기만 한다 — 위로 떠오르는 transform도, 열리는 clip-path 전환도 없다.
  test('scroll reveals on a work case do not move', async ({ page }) => {
    await page.goto('/work/ondobeach/')
    const rise = page.locator('.rise-in')
    const title = page.locator('.reveal')
    await expect(rise).toHaveCount(4) // 「화면」의 그림 넷 — 0개면 아래 반복이 아무것도 안 보고 통과한다
    await expect(title).toHaveCount(5) // 스크롤 등장이 걸린 구역 제목 다섯 — 첫 화면 안의 「무엇」은 걸지 않는다
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(600)
    for (const el of await rise.all()) expect(await el.evaluate((n) => getComputedStyle(n).transform)).toBe('none')
    // 드러난 제목의 clip-path는 `inset(0px)`(전부 보임)으로 끝난다 — 닫힌 모양이 아니고, 전환이 없어야 움직임이 없다
    for (const el of await title.all()) {
      const { clip, dur } = await el.evaluate((n) => ({ clip: getComputedStyle(n).clipPath, dur: getComputedStyle(n).transitionDuration }))
      expect(['none', 'inset(0px)']).toContain(clip)
      expect(dur).toBe('0s')
    }
  })

  // 서비스가 0건인 「준비 중」 쪽도 같은 띠 — 멈춤과 움직임을 짝으로 잰다(멈춤만 재면 캔버스가 아무것도 안 그려도 통과한다)
  test('the services list band canvas stands still', async ({ page }) => {
    await page.goto('/services/')
    await page.waitForTimeout(800)
    const a = await page.locator('canvas').first().screenshot()
    await page.waitForTimeout(1000)
    const b = await page.locator('canvas').first().screenshot()
    expect(a.equals(b)).toBe(true)
  })

  test('the about band canvas stands still', async ({ page }) => {
    await page.goto('/about/')
    await page.waitForTimeout(800)
    const a = await page.locator('canvas').first().screenshot()
    await page.waitForTimeout(1000)
    const b = await page.locator('canvas').first().screenshot()
    expect(a.equals(b)).toBe(true)
  })

  // 소개의 구역 제목은 clip-path로만 드러난다(transform은 늘 none이라 그것으로는 공허하다) — 열린 모양으로 끝나고 전환이 없어야 한다
  test('scroll reveals on the about page do not move', async ({ page }) => {
    await page.goto('/about/')
    const title = page.locator('main .reveal')
    await expect(title).toHaveCount(3) // AI를 쓰는 방식 · 다루는 기술 · 채널 — 첫 화면 안의 「하는 일」은 걸지 않는다
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(600)
    for (const el of await title.all()) {
      const { clip, dur } = await el.evaluate((n) => ({ clip: getComputedStyle(n).clipPath, dur: getComputedStyle(n).transitionDuration }))
      expect(['none', 'inset(0px)']).toContain(clip)
      expect(dur).toBe('0s')
    }
  })
})

test('without reduced motion the canvas moves', async ({ page }) => {
  await page.goto('/')
  await page.waitForTimeout(800)
  const a = await page.locator('canvas').first().screenshot()
  await page.waitForTimeout(1000)
  expect(a.equals(await page.locator('canvas').first().screenshot())).toBe(false)
})

test('without reduced motion the work list band canvas moves', async ({ page }) => {
  await page.goto('/work/')
  await page.waitForTimeout(800)
  const a = await page.locator('canvas').first().screenshot()
  await page.waitForTimeout(1000)
  expect(a.equals(await page.locator('canvas').first().screenshot())).toBe(false)
})

test('without reduced motion the services list band canvas moves', async ({ page }) => {
  await page.goto('/services/')
  await page.waitForTimeout(800)
  const a = await page.locator('canvas').first().screenshot()
  await page.waitForTimeout(1000)
  expect(a.equals(await page.locator('canvas').first().screenshot())).toBe(false)
})

test('without reduced motion the about band canvas moves', async ({ page }) => {
  await page.goto('/about/')
  await page.waitForTimeout(800)
  const a = await page.locator('canvas').first().screenshot()
  await page.waitForTimeout(1000)
  expect(a.equals(await page.locator('canvas').first().screenshot())).toBe(false)
})

// 위 모션 줄이기 시험의 짝 — 아직 안 본 제목은 닫힌 clip-path로 기다린다
test('without reduced motion an unseen about title waits clipped', async ({ page }) => {
  await page.goto('/about/')
  const last = page.getByRole('heading', { level: 2, name: '채널' })
  await expect(last).toHaveCount(1)
  expect(await last.evaluate((n) => getComputedStyle(n).clipPath)).toBe('inset(0px 0px 100%)')
})

// 위 모션 줄이기 시험의 짝 — 아직 안 본 그림은 아래로 밀려 있어야, 「옮겨지지 않았다」가 공허하지 않다
test('without reduced motion an unseen shot waits offset below', async ({ page }) => {
  await page.goto('/work/ondobeach/')
  const last = page.locator('.rise-in').last()
  await expect(last).toHaveCount(1)
  expect(await last.evaluate((n) => getComputedStyle(n).transform)).not.toBe('none')
})

test('words rise one after another when scripts run', async ({ page }) => {
  await page.goto('/')
  const words = page.locator('.hero-word')
  expect(await words.first().evaluate((el) => getComputedStyle(el).animationName)).toBe('rise')
  expect(await words.nth(3).evaluate((el) => getComputedStyle(el).animationDelay)).toBe('0.24s')
})

test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false })
  test('the sentence is visible and does not animate', async ({ page }) => {
    await page.goto('/')
    const w = page.locator('.hero-word').first()
    await expect(w).toBeVisible()
    expect(await w.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    expect(await w.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
    await expect(page.getByText('AI와 함께 답을 찾아가며, 그 과정을 기록으로 남깁니다.')).toBeVisible()
    await expect(page.locator('.dot-pause')).toBeHidden()
  })
})
