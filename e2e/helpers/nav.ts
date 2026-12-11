import { expect, type Page } from '@playwright/test'

/** globals.css의 좁은 화면 경계(`@media (max-width: 860px)`)와 같은 값 — 이 폭 이하에서만 탭이 「메뉴」 뒤에 접힌다. */
const NARROW_MAX = 860

/**
 * 사이트 내비의 탭이 보이는 상태로 만든다. **폭으로 가른다** — 「메뉴 단추가 보이는가」로 가르면
 * 경계가 잘못 넓어져 넓은 화면에서도 탭이 접히는 회귀를 펼쳐서 덮어 버린다.
 * - 좁은 폭: 「메뉴」 단추가 보인다고 단정한 뒤 펼치고 `aria-expanded="true"`까지 확인한다.
 * - 넓은 폭: 「메뉴」 단추가 숨어 있다고 단정한다(탭은 처음부터 한 줄이다).
 */
export async function openNavTabs(page: Page): Promise<void> {
  const narrow = await page.evaluate((max) => matchMedia(`(max-width: ${max}px)`).matches, NARROW_MAX)
  const menu = page.getByRole('navigation', { name: '사이트' }).getByRole('button', { name: '메뉴' })
  if (!narrow) {
    await expect(menu).toBeHidden()
    return
  }
  await expect(menu).toBeVisible()
  // 여닫기는 popoverTarget이 스크립트 없이 하지만 aria-expanded는 하이드레이션 뒤에야 붙는다 — 기다린 뒤 눌러야 아래 단정이 선다.
  await page.waitForLoadState('networkidle')
  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
}
