import { expect, type Page } from '@playwright/test'

/**
 * 이 폭(px)부터는 탭 셋이 한 줄이고, 이보다 좁으면 「메뉴」 뒤에 접힌다. globals.css의 접힘 경계(`@media not all and (min-width: 345px)`)와
 * components/site/SiteNav.tsx의 같은 이름 값과 짝이다 — 셋을 함께 바꾼다.
 */
export const NAV_FOLD_BELOW = 345

/**
 * 사이트 내비의 탭이 보이는 상태로 만든다. **폭으로 가른다** — 「메뉴 단추가 보이는가」로 가르면
 * 경계가 잘못 넓어져 넓은 화면에서도 탭이 접히는 회귀를 펼쳐서 덮어 버린다.
 * - 좁은 폭: 「메뉴」 단추가 보인다고 단정한 뒤 펼치고 `aria-expanded="true"`까지 확인한다.
 * - 넓은 폭: 「메뉴」 단추가 숨어 있다고 단정한다(탭은 처음부터 한 줄이다).
 */
export async function openNavTabs(page: Page): Promise<void> {
  // 스타일의 접힘 블록과 같은 꼴의 질의로 가른다 — 「max-width: 이 값 − 1」로 쓰면 344와 345 사이의 소수 폭에서 접힌 폭을 못 알아본다.
  const narrow = await page.evaluate((below) => matchMedia(`not all and (min-width: ${below}px)`).matches, NAV_FOLD_BELOW)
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
