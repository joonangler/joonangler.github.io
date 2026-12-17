import { test, expect, type Page } from '@playwright/test'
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
})

// 구역은 셋(프로필 띠 → 문장 → 이력)이고 모두 첫 화면에서 이어진다 — 스크롤 등장을 걸지 않는다(숨김이 스크립트가 늦을 때 글자를 숨기고 휴대폰 LCP를 민다).
for (const [w, h] of [
  [320, 568],
  [390, 844],
  [1440, 900],
] as const) {
  test.describe(`${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } })
    test('the band starts inside the first screen and nothing on the page waits for scroll reveal', async ({ page }) => {
      await page.goto('/about/')
      // 양성 대조: 띠의 이름이 첫 화면 안에 있고, 이력 구역이 그려졌다
      expect((await page.locator('main .about-name').boundingBox())!.y).toBeLessThan(h)
      await expect(page.locator('main .history-row')).toHaveCount(14)
      await expect(page.locator('main .reveal, main .rise-in')).toHaveCount(0)
    })
  })
}

// 낱말 링크(이메일 · 채널)와 「작업 →」: 누르는 자리 44px과 사이트의 초점 테두리(2px 실선)
test.describe('the word links', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  const ring = (page: Page, sel: string) =>
    page.locator(sel).evaluate((el) => {
      ;(el as HTMLElement).focus()
      return [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineWidth]
    })
  test('are 44px touch targets with the site focus ring', async ({ page }) => {
    await page.goto('/about/')
    await page.waitForLoadState('networkidle')
    const targets = ['main .about-links .email-word__button', 'main .about-links a[target="_blank"]', 'main .history-more >> nth=0', 'main .history-more >> nth=1']
    await expect(page.locator('main .about-links a[target="_blank"]')).toHaveCount(1) // webServer.env의 GitHub 자리 주소
    await expect(page.locator('main .history-more')).toHaveCount(2)
    for (const sel of targets) {
      const box = (await page.locator(sel).boundingBox())!
      expect(box.height, sel).toBeGreaterThanOrEqual(44)
      // 브라우저 기본 링은 outline-style이 auto다
      expect(await ring(page, sel), sel).toEqual(['solid', '2px'])
    }
  })
})

// 그래프의 점은 그 줄 이름의 첫 줄 가운데에 선다 — 글자의 첫 줄 상자(Range)의 가운데와 점의 가운데를 견준다.
// 점은 CSS로만 붙는다: 폭이 바뀌어 줄바꿈이 달라져도, 글꼴이 대체 글꼴이어도 맞아야 한다.
// 실린 웹 글꼴(Pretendard) 면의 수 — 대체 글꼴 시험과 보통 시험을 가른다
const loadedWebFaces = (page: Page) => page.evaluate(() => [...document.fonts].filter((f) => /Pretendard/.test(f.family) && f.status === 'loaded').length)

async function dotOffsets(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('main .history-row')].map((row) => {
      const name = row.querySelector('.history-name')!
      const text = [...name.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())!
      const range = document.createRange()
      range.selectNodeContents(text)
      const first = range.getClientRects()[0]
      const dot = row.querySelector('.history-rail__dot')!.getBoundingClientRect()
      return {
        name: name.textContent!,
        off: Math.abs(dot.top + dot.height / 2 - (first.top + first.height / 2)),
        dotLeftOfName: dot.right < first.left,
        dotSize: [Math.round(dot.width), Math.round(dot.height)],
      }
    }),
  )
}
const expectAligned = (rows: Awaited<ReturnType<typeof dotOffsets>>) => {
  expect(rows).toHaveLength(14) // 0줄이면 아래가 공허하다
  for (const r of rows) {
    expect(r.off, `${r.name}: dot vs first line center`).toBeLessThanOrEqual(2)
    expect(r.dotLeftOfName, `${r.name}: dot sits in the rail`).toBe(true)
    expect(r.dotSize, `${r.name}: one dot size`).toEqual([10, 10])
  }
}

test.describe('history graph dots', () => {
  for (const width of [320, 390, 860, 861, 1440]) {
    test(`${width}px: every dot sits on the middle of its name's first line`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/about/')
      await page.evaluate(() => document.fonts.ready)
      expect(await loadedWebFaces(page)).toBeGreaterThan(0)
      expectAligned(await dotOffsets(page))
    })
  }

  test('they follow a width change without a reload', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/about/')
    await page.evaluate(() => document.fonts.ready)
    const wideLines = await page.locator('main .history-row').first().evaluate((r) => r.getBoundingClientRect().height)
    await page.setViewportSize({ width: 320, height: 800 })
    const narrowLines = await page.locator('main .history-row').first().evaluate((r) => r.getBoundingClientRect().height)
    expect(narrowLines).toBeGreaterThan(wideLines) // 좁은 폭에서 줄바꿈이 실제로 달라졌다
    expectAligned(await dotOffsets(page))
  })

  test('they hold with the fallback font (the web font never arrives)', async ({ page }) => {
    await page.route(/\/fonts\/pretendard\//, (route) => route.abort())
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/about/')
    await page.evaluate(() => document.fonts.ready)
    expect(await loadedWebFaces(page)).toBe(0)
    expectAligned(await dotOffsets(page))
  })

  // 선은 줄 상자 밖으로 길게 그려지고 줄 상자가 자른다 — 쪽이 그만큼 길어지면 안 된다
  test('the long rail lines do not lengthen the page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/about/')
    const past = await page.evaluate(() => document.documentElement.scrollHeight - (document.querySelector('footer')!.getBoundingClientRect().bottom + scrollY))
    expect(Math.abs(past)).toBeLessThanOrEqual(1)
  })
})

// 스크립트가 없어도 소개의 글은 모두 읽힌다 — 「이메일」은 메일 링크로 남고, 그래프는 그대로 선다.
// 대비 헬퍼는 누적 불투명도 0인 요소를 건너뛴다 — 스크립트를 꺼서 숨김이 걸리지 않은 상태로 모든 글자를 잰다.
// 내비 페이드인 도중에 재면 옅은 상태가 잡힌다 — 모션 줄이기로 연다.
test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' })
  test('every line shows, 이메일 is a mail link, and nothing is below 4.5:1', async ({ page }) => {
    await page.goto('/about/')
    await expect(page.getByRole('heading', { level: 2, name: '이력', exact: true })).toHaveCount(1) // 쪽이 다 그려졌다
    const main = page.locator('main')
    for (const sel of ['.about-photo img', '.about-name', '.about-bio', '.about-statement']) await expect(main.locator(sel)).toBeVisible()
    const rows = main.locator('.history-row')
    await expect(rows).toHaveCount(14)
    for (const row of await rows.all()) {
      await expect(row.locator('.history-when')).toBeVisible()
      await expect(row.locator('.history-name')).toBeVisible()
    }
    await expect(main.locator('.history-desc')).toHaveCount(12) // 설명 없는 줄: 블로그 · 자격
    for (const d of await main.locator('.history-desc').all()) await expect(d).toBeVisible()
    await expect(main.locator('.history-rail__dot')).toHaveCount(14)
    const mail = main.getByRole('link', { name: '이메일', exact: true })
    await expect(mail).toBeVisible()
    expect(await mail.getAttribute('href')).toMatch(/^mailto:/)
    await expect(main.getByRole('button', { name: '이메일' })).toBeHidden()
    expect(await lowContrast(page)).toEqual([])
  })
})
