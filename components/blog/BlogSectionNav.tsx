'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const SECTIONS = [
  { label: '글', href: '/posts/', prefix: '/posts' },
  { label: '시리즈', href: '/series/', prefix: '/series' },
  { label: '태그', href: '/tags/', prefix: '/tags' },
  { label: '검색', href: '/search/', prefix: '/search' },
] as const

function isIn(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/**
 * 블로그 구역의 하위 길(글·시리즈·태그·검색) — 제목 위의 작은 글자 링크 한 줄.
 * 사이트 내비가 블로그 안의 하위 길을 갖지 않으므로 여기서 보인다. 링크 모양은 사이트의 「전체 보기」(.home-more)와 같고,
 * 지금 있는 곳은 사이트 내비의 탭처럼 글자색이 흰색이 되는 것으로 보인다(aria-current).
 */
export function BlogSectionNav() {
  const pathname = usePathname() ?? ''

  return (
    <div className="site-wrap">
      <nav aria-label="블로그" className="blog-tabs">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            aria-current={isIn(pathname, s.prefix) ? 'page' : undefined}
            className="home-more"
          >
            {s.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
