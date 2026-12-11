import { test, expect } from '@playwright/test'

// 공개 전 손질: 띠를 없앤 화면(서비스 · 작업 · 소개 · 문의). 서비스가 0건인 동안(content/services가 비어 있는 동안)의 화면이다.
// 문장은 사용자 답의 글자 그대로 적는다 — 문안 객체를 읽으면 객체가 틀려도 통과한다.

// 띠를 없앤 화면마다 h1이 하나 — 작업 · 소개는 화면에서 숨긴 제목, 서비스는 보이는 제목. 404 화면에도 h1이 있으니 글자와 응답 코드를 함께 본다.
const BANDLESS: { path: string; h1: string; hidden: boolean }[] = [
  { path: '/work/', h1: '작업', hidden: true },
  { path: '/about/', h1: '소개', hidden: true },
  { path: '/services/', h1: '서비스', hidden: false },
  { path: '/contact/', h1: '문의', hidden: true },
]
for (const { path, h1, hidden } of BANDLESS) {
  test(`${path} has no band and exactly one ${hidden ? 'hidden' : 'visible'} h1`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res!.status()).toBe(200)
    await expect(page.locator('.page-band')).toHaveCount(0)
    await expect(page.locator('main h1')).toHaveCount(1)
    await expect(page.locator('main h1')).toHaveText(h1)
    const box = (await page.locator('main h1').boundingBox())!
    if (hidden) {
      await expect(page.locator('main h1')).toHaveClass(/\bsr-only\b/)
      expect(box.width * box.height).toBeLessThanOrEqual(1) // 화면에는 안 보이고 보조 기술만 읽는다
    } else {
      await expect(page.locator('main h1')).not.toHaveClass(/\bsr-only\b/)
      expect(box.height).toBeGreaterThan(30) // 양성 대조: 보이는 제목은 실제 크기를 가진다
    }
  })
}

// 띠를 없앤 화면의 첫 내용이 떠 있는 내비에 가리지 않는다(내비 아래 여백). 홈의 같은 시험과 같은 방식으로 내비 상자와 견준다.
for (const width of [320, 390, 1440]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })
    for (const sel of ['/work/|main .card', '/about/|main .about-intro p', '/services/|main h1', '/contact/|main .email-copy']) {
      const [path, first] = sel.split('|')
      test(`${path}: the first content starts below the floating nav`, async ({ page }) => {
        await page.goto(path)
        const nav = (await page.locator('.site-nav').boundingBox())!
        const navBottom = nav.y + nav.height
        const top = (await page.locator(first).first().boundingBox())!.y
        expect(top).toBeGreaterThan(navBottom)
      })
    }
  })
}

// 문의 화면의 첫 내용(주소)은 같은 띠 없는 화면인 소개의 첫 내용과 같은 높이에서 시작한다
for (const width of [320, 390, 1440]) {
  test(`/contact/ at ${width}px: the address starts where the about screen's first content does`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/about/')
    const about = (await page.locator('main .about-intro p').first().boundingBox())!.y
    await page.goto('/contact/')
    // 줄 상자(.email-copy)의 위를 잰다 — 주소 글자는 48px 복사 단추와 가운데 맞춤이라 좁은 폭에서 10px 낮게 앉는다
    const contact = (await page.locator('main .email-copy').boundingBox())!.y
    expect(about, 'about first content is read').toBeGreaterThan(100)
    expect(Math.abs(contact - about), `contact ${contact} vs about ${about}`).toBeLessThanOrEqual(0.6)
  })
}

test.describe('contact page', () => {
  test('keeps the address and the channels, and drops the intake guidance', async ({ page }) => {
    const res = await page.goto('/contact/')
    expect(res!.status()).toBe(200)
    await expect(page.locator('main h1')).toHaveText('문의')
    await expect(page.locator('main .email-copy__address')).toHaveCount(1)
    await expect(page.locator('main .contact-line__channels a')).toHaveCount(1) // webServer.env의 GitHub 자리 주소
    // 띠와 띠 문장은 없다 — 지우기 전 글자 그대로 찾아 0개임을 본다. 화면에 글이 있다는 양성 대조(주소 칸)를 함께 건다
    await expect(page.locator('.page-band')).toHaveCount(0)
    await expect(page.locator('main', { hasText: '하려는 일을 알려 주세요' })).toHaveCount(0)
    expect((await page.locator('main').innerText()).length).toBeGreaterThan(5)
    // 아직 일을 받지 않는다 — 접수 안내도 없다
    for (const gone of ['보낼 때 적으면 좋은 것', '증상 화면', '오류 메시지', '배포할 곳', '먼저 상담으로', '결제 방법']) {
      await expect(page.locator('main', { hasText: gone }), gone).toHaveCount(0)
    }
    await expect(page.locator('main h2')).toHaveCount(0)
  })
})
