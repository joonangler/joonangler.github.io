import { test, expect, devices } from '@playwright/test'

test.describe('Responsive Design', () => {
  test('should be responsive on mobile (320px)', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 320, height: 568 },
    })
    const page = await context.newPage()

    await page.goto('/')

    // 페이지가 로드되는지 확인
    await expect(page.locator('body')).toBeVisible()

    // 콘텐츠가 잘리지 않고 표시되는지 확인
    const body = page.locator('body')
    const bodyWidth = await body.evaluate((el) => el.scrollWidth)
    const viewportWidth = 320

    // 수평 스크롤이 없어야 함 (약간의 여유 허용)
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 20)

    await context.close()
  })

  test('should be responsive on tablet (768px)', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 768, height: 1024 },
    })
    const page = await context.newPage()

    await page.goto('/posts/')

    await expect(page.locator('body')).toBeVisible()

    // 포스트 그리드 레이아웃 확인
    const posts = page.locator('article, [data-testid="post-card"]')
    const count = await posts.count()
    expect(count).toBeGreaterThan(0)

    await context.close()
  })

  test('should be responsive on desktop (1024px)', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
    })
    const page = await context.newPage()

    await page.goto('/')

    await expect(page.locator('body')).toBeVisible()

    // 데스크톱 레이아웃 확인 — 내비는 떠 있어서(position: fixed) <header>의 상자 크기가 0이다
    const nav = page.getByRole('navigation', { name: '사이트' })
    await expect(nav).toBeVisible()

    await context.close()
  })

  test('should have working mobile menu', async ({ browser }) => {
    const context = await browser.newContext({
      ...devices['iPhone 12'],
      viewport: { width: 320, height: 568 }, // 탭이 「메뉴」 뒤에 접히는 폭 — iPhone 12의 390은 이제 한 줄이다(nav-fold.spec)
    })
    const page = await context.newPage()

    await page.goto('/')
    await page.waitForLoadState('networkidle') // 하이드레이션 전에 누르면 단추가 아무 일도 하지 않는다

    // 사이트 내비만 본다 — 페이지 전체의 nav는 개발 서버의 오류 오버레이 <nav>까지 잡는다
    const nav = page.getByRole('navigation', { name: '사이트' })
    const menuButton = nav.getByRole('button', { name: '메뉴' })
    const tabs = nav.locator('#site-nav-tabs')

    // 접히는 폭(345px 아래)에서는 탭이 접혀 있고 「메뉴」 단추가 보인다
    await expect(nav).toBeVisible()
    await expect(menuButton).toBeVisible()
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(tabs).toBeHidden()

    // 누르면 탭이 펼쳐진다
    await menuButton.click()
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
    await expect(tabs).toBeVisible()
    await expect(tabs.getByRole('link', { name: '블로그' })).toBeVisible()

    await context.close()
  })

  test('should handle touch interactions on mobile', async ({ browser }) => {
    const context = await browser.newContext({
      ...devices['Pixel 5'],
    })
    const page = await context.newPage()

    await page.goto('/posts/')

    // 포스트 카드 탭 테스트
    const firstPost = page.locator('main a[href^="/posts/"]:has(article)').first()
    await firstPost.tap()

    // 포스트 상세 페이지로 이동 확인
    await page.waitForLoadState('networkidle')

    // 콘텐츠 확인 — 글 화면이다
    await expect(page).toHaveURL(/\/posts\/.+\//)
    await expect(page.getByRole('main')).toBeVisible()

    await context.close()
  })

  test('should have readable font sizes on mobile', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 375, height: 667 }, // iPhone SE
    })
    const page = await context.newPage()

    await page.goto('/')

    // 본문 폰트 크기 확인 (최소 14px 이상 권장)
    const fontSize = await page.evaluate(() => {
      const body = document.body
      const style = window.getComputedStyle(body)
      return parseFloat(style.fontSize)
    })

    expect(fontSize).toBeGreaterThanOrEqual(14)

    await context.close()
  })
})
