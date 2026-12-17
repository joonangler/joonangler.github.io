import { test, expect } from '@playwright/test'

// 바닥에도 같은 이름의 링크가 있고, getByRole은 display:none인 요소를 건너뛴다 — 내비의 탭 묶음으로 범위를 좁혀야 의미가 있다.
const tabs = (page: import('@playwright/test').Page) => page.locator('#site-nav-tabs')

test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } })

  // 좁은 화면에서는 탭이 접혀 있고, 「메뉴」 단추(popovertarget)가 스크립트 없이 연다 — 열어서 닿는 것도 닿는 것이다.
  test('every ready tab is reachable on a narrow screen by opening the menu', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('navigation', { name: '사이트' }).getByRole('button', { name: '메뉴' }).click()
    for (const name of ['작업', '블로그', '소개']) {
      await expect(tabs(page).getByRole('link', { name, exact: true })).toBeVisible()
    }
  })
})

test.describe('with javascript', () => {
  test.use({ viewport: { width: 320, height: 844 } })

  test('tabs are folded until the menu button is pressed, and open tabs are at least 44px tall', async ({ page }) => {
    await page.goto('/')
    await expect(tabs(page)).toBeHidden()
    await page.getByRole('button', { name: '메뉴' }).click()
    const tab = tabs(page).getByRole('link', { name: '작업', exact: true })
    await expect(tab).toBeVisible()
    expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  })
})

test.describe('new screens without javascript', () => {
  test.use({ javaScriptEnabled: false })

  // 숨김은 카드 자신이 아니라 바깥 래퍼(.rise-in)·제목(.reveal)이 쥔다 — 조상까지 올라가며 실제로 보이는지 잰다.
  for (const path of ['/', '/work/', '/work/ondobeach/', '/work/homepage/', '/about/']) {
    test(`${path}: nothing in main is hidden by the reveal styles`, async ({ page }) => {
      await page.goto(path)
      const hidden = await page.evaluate(() => {
        const out: string[] = []
        for (const el of document.querySelectorAll<HTMLElement>('main *')) {
          if (!el.textContent?.trim() || el.closest('.sr-only')) continue // sr-only는 일부러 화면에서만 숨긴다
          let opacity = 1
          let clipped = false
          for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
            const cs = getComputedStyle(n)
            opacity *= parseFloat(cs.opacity)
            if (cs.clipPath !== 'none') clipped = true
          }
          if (opacity < 1 || clipped) out.push(`${el.tagName.toLowerCase()}.${el.className}`)
        }
        return out
      })
      expect(hidden).toEqual([])
    })
  }
})

// 소개의 「이메일」: 스크립트가 있든 없든 같은 메일 링크 하나다 — 모양(상자 · 글자 · 밑줄)과 동작(메일 주소로 가는 링크)이 같고 단추는 없다
test('the mail word is the same mail link with and without javascript', async ({ browser }) => {
  const look = async (javaScriptEnabled: boolean) => {
    const context = await browser.newContext({ javaScriptEnabled, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto('/about/')
    const link = page.locator('main').getByRole('link', { name: '이메일', exact: true })
    await expect(link).toBeVisible()
    await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(1)
    await expect(page.locator('main button')).toHaveCount(0)
    if (javaScriptEnabled) await page.waitForLoadState('networkidle')
    const got = await link.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return {
        js: document.documentElement.classList.contains('js'),
        href: el.getAttribute('href')!.startsWith('mailto:') && !el.getAttribute('href')!.includes('?'),
        target: el.getAttribute('target'),
        box: [r.x, r.y + scrollY, r.width, r.height].map(Math.round),
        style: [cs.display, cs.fontSize, cs.fontWeight, cs.color, cs.textDecorationLine, cs.cursor],
      }
    })
    await context.close()
    return got
  }
  const off = await look(false)
  const on = await look(true)
  expect([off.js, on.js]).toEqual([false, true]) // 두 쪽을 실제로 갈랐다
  expect(on.href).toBe(true)
  expect(on.target).toBeNull()
  expect({ ...on, js: null }).toEqual({ ...off, js: null })
})
