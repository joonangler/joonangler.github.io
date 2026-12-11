import { test, expect } from '@playwright/test'
import { BLOG_PAGES } from './helpers/blog-pages'
import { measureBlog, measureSite, near, settle } from './helpers/align'

// 블로그 화면이 사이트 화면과 같은 폭 · 제목 · 머리 · 여백을 갖는지 — 같은 실행에서 두 화면을 재어 견준다.
// 기준 값은 코드에 적지 않고 서비스 「준비 중」 화면(/services/)에서 읽는다. 글이 없는 화면은 blog-empty.spec.ts가 같은 도우미로 본다.

const WIDTHS = [320, 390, 1440]

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })

    for (const path of BLOG_PAGES) {
      test(`${path}: the first glyph sits on the footer name line`, async ({ page }) => {
        await measureSite(page) // 기준 화면도 같은 선에 선다 — 양성 대조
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
