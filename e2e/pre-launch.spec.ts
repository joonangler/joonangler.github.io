import { test, expect } from '@playwright/test'

// 공개 전 손질: 띠를 없앤 화면(작업 · 소개).
// 문장은 사용자 답의 글자 그대로 적는다 — 문안 객체를 읽으면 객체가 틀려도 통과한다.

// 띠를 없앤 화면마다 h1이 하나 — 화면에서 숨긴 제목이다. 404 화면에도 h1이 있으니 글자와 응답 코드를 함께 본다.
const BANDLESS: { path: string; h1: string }[] = [
  { path: '/work/', h1: '작업' },
  { path: '/about/', h1: '소개' },
]
for (const { path, h1 } of BANDLESS) {
  test(`${path} has no band and exactly one hidden h1`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res!.status()).toBe(200)
    await expect(page.locator('.page-band')).toHaveCount(0)
    await expect(page.locator('main h1')).toHaveCount(1)
    await expect(page.locator('main h1')).toHaveText(h1)
    const box = (await page.locator('main h1').boundingBox())!
    await expect(page.locator('main h1')).toHaveClass(/\bsr-only\b/)
    expect(box.width * box.height).toBeLessThanOrEqual(1) // 화면에는 안 보이고 보조 기술만 읽는다
  })
}

// 띠를 없앤 화면의 첫 내용이 떠 있는 내비에 가리지 않는다(내비 아래 여백). 홈의 같은 시험과 같은 방식으로 내비 상자와 견준다.
for (const width of [320, 390, 1440]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })
    for (const sel of ['/work/|main .card', '/about/|main .about-band']) {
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

// 소개의 프로필 띠: 「이메일」이 먼저, 채널 낱말 링크가 다음이다. 메일 주소 글자와 일을 받는다는 문장은 화면에 없다.
test.describe('about profile band', () => {
  test('keeps the mail word first and the channels after it, with no address text and no intake guidance', async ({ page }) => {
    const res = await page.goto('/about/')
    expect(res!.status()).toBe(200)
    const links = page.locator('main .about-band .about-links')
    await expect(links).toHaveCount(1)
    await expect(links.locator('a[href^="mailto:"]')).toHaveCount(1)
    await expect(links.locator('a[target="_blank"]')).toHaveCount(1) // webServer.env의 GitHub 자리 주소
    // 문서 순서: 메일 → 채널, 띠는 소개의 첫 구역
    const order = await links.evaluate((el) => {
      const mail = el.querySelector('a[href^="mailto:"]')!
      const channel = el.querySelector('a[target="_blank"]')!
      return { mailFirst: !!(mail.compareDocumentPosition(channel) & Node.DOCUMENT_POSITION_FOLLOWING), first: el.closest('.about')!.firstElementChild === el.closest('.about-band') }
    })
    expect(order).toEqual({ mailFirst: true, first: true })
    // 주소 글자는 보이지 않는다 — 링크의 주소(webServer.env의 자리 주소)가 화면 글에 없다
    const address = (await links.locator('a[href^="mailto:"]').getAttribute('href'))!.replace(/^mailto:/, '')
    const text = await page.locator('main').innerText()
    expect(text.length).toBeGreaterThan(5) // 양성 대조: 화면에 글이 있다
    expect(text.includes(address), 'the address is not shown as text').toBe(false)
    // 띠와 접수 안내 · 옛 구역은 없다 — 지우기 전 글자 그대로 찾아 0개임을 본다
    await expect(page.locator('.page-band')).toHaveCount(0)
    for (const gone of ['하려는 일을 알려 주세요', '보낼 때 적으면 좋은 것', '증상 화면', '오류 메시지', '배포할 곳', '먼저 상담으로', '결제 방법', '문의하기', '일을 맡습니다', 'AI를 쓰는 방식', '다루는 기술', '연락 · 채널']) {
      await expect(page.locator('main', { hasText: gone }), gone).toHaveCount(0)
    }
  })
})
