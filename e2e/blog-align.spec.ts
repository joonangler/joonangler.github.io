import { test, expect } from '@playwright/test'
import { BLOG_PAGES } from './helpers/blog-pages'
import { measureBlog, measureSite, near, settle, valuesOf } from './helpers/align'

// 블로그 화면이 사이트 화면과 같은 폭 · 제목 · 머리 · 여백을 갖는지 — 같은 실행에서 두 화면을 재어 견준다.
// 기준 값은 코드에 적지 않고 사이트 화면에서 읽는다 — 제목 · 한 줄은 작업 사례 머리, 아래 여백은 작업 목록(e2e/helpers/align.ts 머리말). 글이 없는 화면은 blog-empty.spec.ts가 같은 도우미로 본다.

const WIDTHS = [320, 390, 1440]
// 마지막 상자 아래가 곧 칸의 아래 여백인 목록 화면
const LISTS = ['/posts/', '/series/', '/series/e2e-series/', '/tags/', `/tags/${encodeURIComponent('시험')}/`]
// 보이는 페이지 제목이 있는 블로그 화면(글 상세는 글의 제목이라 이 규칙 밖이다)
const TITLED = BLOG_PAGES.filter((p) => !p.startsWith('/posts/') || p === '/posts/')

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })

    for (const path of BLOG_PAGES) {
      test(`${path}: the first glyph sits on the footer name line`, async ({ page }) => {
        await measureSite(page) // 기준 화면도 같은 선에 선다 — 양성 대조(measureSite 안)
        const blog = await measureBlog(page, path)
        expect(near(blog.firstTextLeft, blog.footerNameLeft), `${path}: first glyph x ${blog.firstTextLeft} vs footer name x ${blog.footerNameLeft}`).toBe(true)
        // 구역 머리는 자기 칸을 가지므로 첫 글자만으로는 화면 칸을 재지 못한다 — main 안의 사이트 칸마다 안쪽 왼쪽 선이 같아야 한다
        const lines = await page.evaluate(() =>
          [...document.querySelectorAll('main .site-wrap')].map((el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft))
        )
        expect(lines.length, `${path}: site columns in main`).toBeGreaterThanOrEqual(2) // 구역 머리의 칸과 화면의 칸
        for (const x of lines) expect(near(x, blog.footerNameLeft), `${path}: column starts at ${x}, footer name at ${blog.footerNameLeft}`).toBe(true)
      })
    }

    for (const path of TITLED) {
      test(`${path}: the title and the line under it take the site's values and sit on the left`, async ({ page }) => {
        const site = await measureSite(page)
        const blog = await measureBlog(page, path)
        // 제목: 크기 · 굵기 · 자간 · 줄간격 · 색이 작업 사례 머리의 제목과 같다
        expect(blog.h1, `${path}: a visible h1`).not.toBeNull()
        expect(valuesOf(blog.h1!), `${path}: h1 computed values`).toEqual(valuesOf(site.title.h1!))
        // 정렬은 왼쪽 — 글자가 사이트 칸의 왼쪽 선에서 시작한다(가운데면 이 x가 어긋난다)
        expect(['start', 'left'], `${path}: h1 align ${blog.h1!.textAlign}`).toContain(blog.h1!.textAlign)
        expect(near(blog.h1!.left, blog.footerNameLeft), `${path}: h1 x ${blog.h1!.left} vs footer name x ${blog.footerNameLeft}`).toBe(true)
        // 제목 밑 한 줄
        expect(blog.lead, `${path}: a lead line under the h1`).not.toBeNull()
        expect(valuesOf(blog.lead!), `${path}: lead computed values`).toEqual(valuesOf(site.title.lead!))
        expect(['start', 'left'], `${path}: lead align ${blog.lead!.textAlign}`).toContain(blog.lead!.textAlign)
      })
    }

    for (const path of BLOG_PAGES) {
      test(`${path}: the first content starts below the nav by the page-clear offset plus the blog's top gap`, async ({ page }) => {
        const site = await measureSite(page)
        const blog = await measureBlog(page, path)
        expect(near(blog.firstContentTop, site.firstContentTop), `${path}: first content top ${blog.firstContentTop} vs site ${site.firstContentTop}`).toBe(true)
      })
    }

    // 본문 끝 → 화면 끝: 목록 화면은 마지막 상자 아래가 곧 칸의 여백이라 거리를 직접 견준다.
    // 글 상세 · 검색은 마지막 부품(본문 문단 · 검색 팁 상자) 안쪽의 여백이 더해져 거리가 부품의 몫으로 달라진다 — 칸의 규칙값(아래 안쪽 여백)을 견준다.
    for (const path of BLOG_PAGES) {
      test(`${path}: the bottom space below the content is the site's`, async ({ page }) => {
        const site = await measureSite(page)
        const blog = await measureBlog(page, path)
        expect(site.space.wrapPaddingBottom, 'site bottom padding is read').toBeGreaterThan(80)
        expect(near(blog.wrapPaddingBottom, site.space.wrapPaddingBottom), `${path}: column bottom padding ${blog.wrapPaddingBottom} vs site ${site.space.wrapPaddingBottom}`).toBe(true)
        if (LISTS.includes(path)) {
          expect(near(blog.bottomGap, site.space.bottomGap), `${path}: bottom gap ${blog.bottomGap} vs site ${site.space.bottomGap}`).toBe(true)
          // 긴 화면(바닥글이 화면 아래에 붙지 않는 화면)에서는 이 여백이 곧 본문 끝에서 바닥글 위까지다
          if (blog.footerTop > 900) expect(near(blog.footerTop - blog.lastContentBottom, blog.bottomGap), `${path}: to footer ${blog.footerTop - blog.lastContentBottom}`).toBe(true)
        }
      })
    }

    test('/tags/: the gap under the title and the gap between sections are the site values', async ({ page }) => {
      // 사이트 값은 홈에서 읽는다: 구역 사이 = .home-block의 위 안쪽 여백, 제목 → 본문 = .home-grid의 줄 사이 간격
      await page.goto('/')
      await settle(page)
      const home = await page.evaluate(() => ({
        between: parseFloat(getComputedStyle(document.querySelector('.home-block')!).paddingTop),
        titleToBody: parseFloat(getComputedStyle(document.querySelector('.home-grid')!).rowGap),
      }))
      expect(home.between, 'home section gap is read').toBeGreaterThan(80)
      expect(home.titleToBody, 'home title-to-body gap is read').toBeGreaterThan(20)
      await page.goto('/tags/')
      await settle(page)
      const blog = await page.evaluate(() => {
        const head = document.querySelector('main .blog-head')!.getBoundingClientRect()
        const [cloud, all] = [...document.querySelectorAll('main section')].map((el) => el.getBoundingClientRect())
        const h2 = document.querySelector('main section:last-of-type h2')!.getBoundingClientRect()
        return { titleToBody: cloud.top - head.bottom, between: h2.top - cloud.bottom, sections: [cloud, all].length }
      })
      expect(near(blog.titleToBody, home.titleToBody), `title to body ${blog.titleToBody} vs home ${home.titleToBody}`).toBe(true)
      expect(near(blog.between, home.between), `between sections ${blog.between} vs home ${home.between}`).toBe(true)
    })

    test('a post keeps its reading column centered inside the site width', async ({ page }) => {
      await page.goto('/posts/kitchen-sink/')
      await settle(page)
      const { article, footerLeft } = await page.evaluate(() => {
        const a = document.querySelector('main article')!.getBoundingClientRect()
        return { article: { left: a.left, width: a.width }, footerLeft: document.querySelector('.site-footer__name')!.getBoundingClientRect().left }
      })
      const inner = width - 2 * footerLeft // 사이트 칸의 안쪽 폭(좌우 같은 여백)
      if (inner > 768) {
        // 넓은 화면: 본문 칸은 768px 그대로, 화면 가운데
        expect(article.width).toBeCloseTo(768, 0)
        expect(near(article.left, (width - 768) / 2, 1), `column left ${article.left}`).toBe(true)
      } else {
        // 좁은 화면: 본문 칸이 사이트 칸을 가득 채운다
        expect(article.width).toBeCloseTo(inner, 0)
        expect(near(article.left, footerLeft, 1)).toBe(true)
      }
    })
  })
}

test.describe('구역 머리', () => {
  for (const path of BLOG_PAGES) {
    test(`${path}: no name row and no rule above the title, four tabs in the blog landmark`, async ({ page }) => {
      await page.goto(path)
      await settle(page)
      const landmark = page.locator('nav[aria-label="블로그"]')
      await expect(landmark).toHaveCount(1)
      await expect(landmark.getByRole('link')).toHaveText(['글', '시리즈', '태그', '검색'])
      // 이름 줄이 없다 — 블로그 이름 글자가 main 안 어디에도 없다
      await expect(page.locator('main').getByText('Joonangler.log')).toHaveCount(0)
      // 제목 위에 선이 없다 — 제목보다 위에 끝나는 상자 가운데 아래 테두리가 있는 것이 없다
      const ruled = await page.evaluate(() => {
        const h1 = [...document.querySelectorAll('main h1')].find((el) => el.getBoundingClientRect().width > 4)!
        const top = h1.getBoundingClientRect().top
        return [...document.querySelectorAll('main *')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && r.height > 0 && r.bottom <= top + 1 && parseFloat(getComputedStyle(el).borderBottomWidth) > 0 // 보이는 상자만
          })
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`)
      })
      expect(ruled).toEqual([])
    })
  }

  test('the tabs wear the site small-link look, and only the current one turns white', async ({ page }) => {
    const look = (loc: ReturnType<typeof page.locator>) =>
      loc.evaluate((el) => {
        const cs = getComputedStyle(el)
        return { fontSize: cs.fontSize, color: cs.color, line: cs.textDecorationLine, lineColor: cs.textDecorationColor, offset: cs.textUnderlineOffset, padTop: cs.paddingTop }
      })
    await page.goto('/')
    await settle(page)
    expect(await page.locator('main a.home-more').count(), 'the site has its small links').toBeGreaterThan(0)
    const site = await look(page.locator('main a.home-more').first())
    await page.goto('/posts/')
    await settle(page)
    const tabs = page.locator('nav[aria-label="블로그"] a')
    expect(await look(tabs.filter({ hasText: '시리즈' }))).toEqual(site) // 지금이 아닌 탭은 사이트 링크와 같다
    const current = await look(tabs.filter({ hasText: /^글$/ }))
    expect(current.color).toBe('rgb(255, 255, 255)') // 지금 있는 곳은 흰색
    expect(current.color).not.toBe(site.color)
    await expect(tabs.filter({ hasText: /^글$/ })).toHaveAttribute('aria-current', 'page')
  })
})

// 키보드 초점: 사이트 카드 · 사이트 작은 링크에서 읽은 초점 모양과 블로그 쪽 모양이 같다.
// 올림 · 초점은 재기 전에 잡힌 요소의 href · class를 확인한다(구역 머리의 탭이 같은 href 접두를 가진다).
test.describe('키보드 초점', () => {
  const ring = (loc: ReturnType<import('@playwright/test').Page['locator']>) =>
    loc.evaluate((el) => {
      ;(el as HTMLElement).focus()
      const cs = getComputedStyle(el)
      return {
        matches: el.matches(':focus-visible'),
        style: cs.outlineStyle,
        width: cs.outlineWidth,
        color: cs.outlineColor,
        offset: cs.outlineOffset,
        radius: cs.borderTopLeftRadius,
      }
    })

  test('post card, series card and the blog tabs take the site focus look', async ({ page }) => {
    await page.goto('/work/')
    await settle(page)
    const siteCard = await ring(page.locator('main a.card').first())
    expect(siteCard.matches, 'site card shows the focus ring').toBe(true)
    expect(siteCard.style).toBe('solid')
    await page.goto('/')
    await settle(page)
    const siteLink = await ring(page.locator('main a.home-more').first())
    expect(siteLink.matches).toBe(true)

    await page.goto('/posts/')
    await settle(page)
    const postLoc = page.locator('main a.blog-card').first()
    expect(await postLoc.getAttribute('href')).not.toBe('/posts/') // 구역 머리의 탭이 아니라 글 카드다
    expect(await postLoc.locator('h2').count()).toBe(1)
    const post = await ring(postLoc)
    expect(post.matches).toBe(true)
    expect(post).toEqual(siteCard)

    await page.goto('/series/')
    await settle(page)
    const seriesLoc = page.locator('main a.blog-card').first()
    expect(await seriesLoc.getAttribute('href')).not.toBe('/series/')
    expect(await seriesLoc.locator('h3').count()).toBe(1)
    expect(await ring(seriesLoc)).toEqual(siteCard)

    // 구역 머리 링크 — 사이트의 작은 링크(.home-more)와 같다
    const tab = await ring(page.locator('nav[aria-label="블로그"] a').nth(1))
    expect(tab.matches).toBe(true)
    expect(tab).toEqual(siteLink)
  })

  test('the pagination and tag link rings stay as they were (white ring, black gap)', async ({ page }) => {
    await page.goto('/posts/')
    await settle(page)
    const shadow = await page.locator('nav[aria-label="페이지 이동"] a').first().evaluate((el) => {
      ;(el as HTMLElement).focus()
      return getComputedStyle(el).boxShadow
    })
    expect(shadow).toContain('rgb(255, 255, 255)')
    expect(shadow).toMatch(/rgb\(0, 0, 0\) 0px 0px 0px 2px/)
  })
})
