import type { Locator, Page } from '@playwright/test'

/**
 * 스크롤 등장이 아직 열지 않은 링크에 키보드 초점이 들어올 때를 잰다.
 * 링크의 아래 끝을 화면 아래 끝 4px 위에 둔다 — 링크는 화면 안이라 초점이 가도 브라우저가 스크롤하지 않고,
 * 등장 항목의 위끝은 발동선(화면 아래 끝 − 90px)보다 아래라 관찰자도 열지 않는다. 그 자리에서 앞 요소로부터 Tab으로 들어온다.
 * Safari는 기본 설정에서 Tab이 링크를 건너뛰므로 WebKit에서는 Alt+Tab으로 같은 이동을 한다.
 * 돌려주는 것: 초점 전후의 조상 불투명도 곱, 초점이 그 링크에 있는지, 그동안 스크롤이 움직였는지.
 */
export async function tabIntoBand(page: Page, target: Locator, browserName: string) {
  await target.evaluate((el) => {
    const r = el.getBoundingClientRect()
    scrollTo(0, scrollY + r.bottom - innerHeight + 4)
  })
  await page.waitForTimeout(400) // 관찰자가 알릴 틈을 준다 — 여기서 열리면 아래 시험이 공허하다
  const seen = () =>
    target.evaluate((el) => {
      let opacity = 1
      for (let n: Element | null = el; n; n = n.parentElement) opacity *= parseFloat(getComputedStyle(n).opacity)
      return { opacity, focused: document.activeElement === el, y: scrollY }
    })
  const before = await seen()
  await target.evaluate((el) => {
    const all = [...document.querySelectorAll<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"])')]
    all[all.indexOf(el as HTMLElement) - 1].focus({ preventScroll: true })
  })
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  const after = await seen()
  return { before: before.opacity, after: after.opacity, focused: after.focused, scrolled: after.y !== before.y }
}
