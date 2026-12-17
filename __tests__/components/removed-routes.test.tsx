import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import Home from '@/app/page'
import AboutPage from '@/app/about/page'
import WorkPage from '@/app/work/page'
import { SiteFooter } from '@/components/site/SiteFooter'
import { PageBand } from '@/components/site/PageBand'
import { WorkSections } from '@/components/work/WorkSections'
import { getWorkBySlug } from '@/lib/work'

afterEach(() => vi.unstubAllEnvs())

// 서비스 · 문의 화면은 없다 — 어느 화면에서든 그 주소로 가는 링크가 남으면 안 된다.
// CI는 e2e를 돌리지 않으므로(npm run test:run만) 화면을 직접 그려 링크를 모으는 단위 시험으로 둔다.
// 주소 앞부분만 본다: jsdom의 next/link가 끝 슬래시를 떼고, /services/x 같은 아래 주소도 같이 잡힌다.
const REMOVED = /^\/(services|contact)(\/|\?|#|$)/

describe('no link goes to the removed screens', () => {
  it('on the home, about, work list, work case and footer', async () => {
    // 소개의 「이메일」과 채널 링크가 다 그려지도록 값을 준다 — 값이 없으면 그 자리의 링크가 빠져 시험이 얕아진다
    vi.stubEnv('NEXT_PUBLIC_AUTHOR_EMAIL', 'someone@example.com')
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    const work = getWorkBySlug('one')!
    const views = {
      home: render(await Home()),
      about: render(await AboutPage()),
      workList: render(<WorkPage />),
      workCase: render(
        <>
          <PageBand title={work.title} lead={work.summary} />
          <WorkSections work={work} body={null} />
        </>
      ),
      footer: render(<SiteFooter />),
    }
    const found: string[] = []
    let total = 0
    for (const [name, v] of Object.entries(views)) {
      for (const a of v.container.querySelectorAll('a[href]')) {
        total++
        const href = a.getAttribute('href')!
        if (REMOVED.test(href)) found.push(`${name}: ${href}`)
      }
    }
    expect(total).toBeGreaterThan(10) // 링크를 하나도 못 모으면 「0개」가 공허하다
    expect(found).toEqual([])
  })
})
