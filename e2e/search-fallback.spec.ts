import { test, expect, type Page } from '@playwright/test'
import { SEARCH_PAGE } from '../content/site'

// 검색 화면의 대기 자리(Suspense 대기)는 정적 HTML에만 있다 — 개발 서버는 /search/를 서버에서 다 그려서
// 스크립트를 꺼도 검색 칸이 보인다. 운영 빌드(글은 e2e fixtures)에서만 뜻이 있어 E2E_STATIC=1일 때만 돈다.
// 빌드·띄우기·시험·내리기를 한 명령으로: `npm run test:e2e:static` (건너뜀이 있으면 그 명령이 실패한다)
test.skip(!process.env.E2E_STATIC, '운영 빌드(E2E_STATIC=1)에서만 의미가 있다')

const WAIT_MS = 3500 // 안전 장치(lib/js-guard.ts)의 3초보다 길게
// 안내는 스크립트를 쓰지 못할 때만 보인다 — 문장 첫머리로 잡는다(구역 내비에도 같은 이름의 링크가 있어 링크는 안내 문단 아래 줄로 좁힌다)
const GUIDE = SEARCH_PAGE.scriptHelp.text.split('.')[0]
const guide = (page: Page) => page.getByText(GUIDE)
const guideLinks = (page: Page) => guide(page).locator('xpath=following-sibling::p[1]')
const loading = (page: Page) => page.getByText('로딩 중...')
const searchBox = (page: Page) => page.getByPlaceholder('검색어를 입력하세요...')

async function expectGuideShown(page: Page) {
  await expect(guide(page)).toBeVisible()
  await expect(guideLinks(page).locator('a', { hasText: '태그' })).toHaveAttribute('href', '/tags/')
  await expect(guideLinks(page).locator('a', { hasText: '시리즈' })).toHaveAttribute('href', '/series/')
  await expect(loading(page)).toBeHidden()
}

test.describe('검색 안내 — 스크립트를 끈 때', () => {
  test.use({ javaScriptEnabled: false })

  test('the guide shows with links to tags and series', async ({ page }) => {
    await page.goto('/search/')
    await expectGuideShown(page)
  })
})

test.describe('검색 안내 — 묶음 요청을 막은 때', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the loading line shows first, then the guide appears once the guard drops the js class', async ({ page }) => {
    await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, (route) => route.abort())
    await page.goto('/search/')
    // 안전 장치 시간 안에는 아직 기다리는 중이다
    await expect(loading(page)).toBeVisible()
    await expect(guide(page)).toBeHidden()
    await page.waitForTimeout(WAIT_MS)
    await expect(page.locator('html')).not.toHaveClass(/\bjs\b/)
    await expectGuideShown(page)
  })
})

test.describe('검색 안내 — 정상일 때', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the guide stays hidden while the scripts load slowly, and the search box takes over', async ({ page }) => {
    // 하이드레이션이 대기 자리를 통째로 바꾸므로, 받은 뒤에는 안내 노드가 어차피 없다 — 숨김 클래스는 받기 전 구간에서만 보인다.
    // 안전 장치(3초)보다 짧게 늦춰 그 구간을 만든다.
    await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, async (route) => {
      await new Promise((r) => setTimeout(r, 1500))
      await route.continue()
    })
    await page.goto('/search/', { waitUntil: 'commit' })
    await expect(loading(page)).toBeVisible()
    // 폴링하는 toBeHidden은 하이드레이션 뒤 노드가 사라진 것도 통과시킨다 — 이 순간의 보임을 바로 묻는다
    expect(await guide(page).isVisible()).toBe(false)
    await expect(searchBox(page)).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/\bjs\b/)
    await page.waitForTimeout(WAIT_MS)
    await expect(guide(page)).toBeHidden()
  })
})
