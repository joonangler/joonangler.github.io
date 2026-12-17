'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { SITE_TITLE, getActiveNavId, getNavItems } from '@/lib/site'

/** 탭 상자가 지금 열려 있는지. popover를 모르는 브라우저(jsdom 포함)에서는 선택자가 던지므로 닫힘으로 본다. */
function isOpen(el: HTMLElement | null): boolean {
  try {
    return el?.matches(':popover-open') ?? false
  } catch {
    return false
  }
}

/**
 * 이 폭(px)부터는 이름과 탭 셋이 한 줄에 들어가 접지 않는다. globals.css의 내비 접힘 경계(`not all and (min-width: 이 값)`)와 같은 값이다.
 * e2e/helpers/nav.ts의 같은 이름 값과도 짝이다 — 셋을 함께 바꾼다.
 */
const NAV_FOLD_BELOW = 345

/**
 * 접힌 폭의 질의. 스타일의 접힘 블록과 글자까지 같은 꼴이다 — 「이 값 이상이 아니다」로 써야 폭이 정수 사이의 소수일 때도(화면 배율이 정수가
 * 아닌 환경) 스타일이 접은 폭과 이 질의가 참인 폭이 같다. 「max-width: 이 값 − 1」로 쓰면 344와 345 사이에서 둘 다 거짓이 된다.
 */
const FOLDED_QUERY = `not all and (min-width: ${NAV_FOLD_BELOW}px)`

/**
 * 떠 있는 내비. 한 줄에 들어가지 않는 좁은 화면(NAV_FOLD_BELOW 아래)에서는 「메뉴」 단추로 탭 상자를 연다.
 * 여닫기는 단추의 popovertarget이 스크립트 없이 한다 — 스크립트가 꺼져 있거나 화면 코드가 늦게 서도 탭이 본문을 덮지 않는다.
 * 이 컴포넌트가 하는 일은 셋뿐이다: 펼침 상태(aria-expanded)를 맞추고, 탭을 눌러 옮겨 가면 상자를 닫고(내비는 화면을 옮겨도 남는다),
 * 폭이 넓어져 늘 펼친 한 줄이 되면 열려 있던 상자를 닫는다.
 */
export function SiteNav() {
  const pathname = usePathname() ?? ''
  const panel = useRef<HTMLDivElement>(null)
  // 서버 HTML에는 aria-expanded를 적지 않는다 — 스크립트 없이 열리는 동안 거짓 「닫힘」을 알리지 않도록, 상태는 브라우저가 알린다.
  const [expanded, setExpanded] = useState<boolean | undefined>(undefined)
  const activeId = getActiveNavId(pathname)

  // 화면 코드가 서기 전에 이미 연 경우를 따라잡는다.
  useEffect(() => {
    setExpanded(isOpen(panel.current))
  }, [])

  // 좁은 화면에서 열어 둔 채 폭이 넓어지면(가로 전환) 열린 popover는 최상층에 떠 뷰포트 모서리에 남는다 — 닫는다.
  // 접힌 폭이 아니게 되는 순간이 globals.css의 접힘 경계다(같은 질의).
  useEffect(() => {
    const folded = window.matchMedia(FOLDED_QUERY)
    const onChange = () => {
      if (!folded.matches && isOpen(panel.current)) panel.current?.hidePopover()
    }
    folded.addEventListener('change', onChange)
    return () => folded.removeEventListener('change', onChange)
  }, [])

  return (
    <nav className="site-nav" aria-label="사이트">
      <Link href="/" className="site-nav__name">
        {SITE_TITLE}
      </Link>
      <button
        type="button"
        className="site-nav__menu"
        popoverTarget="site-nav-tabs"
        popoverTargetAction="toggle"
        aria-expanded={expanded}
        aria-controls="site-nav-tabs"
      >
        메뉴
      </button>
      <div
        id="site-nav-tabs"
        ref={panel}
        popover="auto"
        className="site-nav__tabs"
        onToggle={(e) => setExpanded(e.newState === 'open')}
      >
        {getNavItems().map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="site-nav__tab"
            aria-current={item.id === activeId ? 'page' : undefined}
            onClick={() => {
              if (isOpen(panel.current)) panel.current?.hidePopover()
            }}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
