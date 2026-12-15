import { test, expect } from '@playwright/test'
import { measureBlog, measureSite, near, valuesOf } from './helpers/align'

// 글이 없는 블로그 화면 — 공개 때 실제로 보이는 화면이다. 글이 있는 화면은 blog-align.spec.ts가 본다.
// 글이 하나도 없는 운영 빌드에서만 뜻이 있어 E2E_BLOG_EMPTY=1일 때만 돈다(content/posts가 없는 저장소 그대로의 빌드):
//   npm run build:production            # POSTS_DIR 없이 — 글 0편
//   out/을 GitHub Pages처럼 푸는 서버(scripts/e2e-static.mjs의 resolveStatic)로 띄우고
//   E2E_BLOG_EMPTY=1 npx playwright test e2e/blog-empty.spec.ts --project=chromium
// 문장은 지우기 전 화면의 글자 그대로 적는다 — 문안 객체를 읽으면 객체가 틀려도 통과한다.
test.skip(!process.env.E2E_BLOG_EMPTY, '글 0편 운영 빌드(E2E_BLOG_EMPTY=1)에서만 의미가 있다')

const EMPTY: { path: string; title: string; sentence: string }[] = [
  { path: '/posts/', title: '글', sentence: '아직 올린 글이 없습니다' },
  { path: '/series/', title: '시리즈', sentence: '아직 시리즈가 없습니다' },
  { path: '/tags/', title: '태그', sentence: '아직 태그가 없습니다' },
]

for (const width of [320, 390, 1440]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })

    for (const { path, title, sentence } of EMPTY) {
      test(`${path}: one visible h1 and the old sentence, set like the site's low band head`, async ({ page }) => {
        const site = await measureSite(page)
        const blog = await measureBlog(page, path)
        // 보이는 h1이 하나, 문장은 앞과 글자까지 같다
        await expect(page.locator('main h1')).toHaveCount(1)
        expect(blog.h1, `${path}: a visible h1`).not.toBeNull()
        expect(blog.h1!.text).toBe(title)
        expect(blog.lead!.text).toBe(sentence)
        // 작업 사례 머리와 같은 꼴 — 제목·한 줄의 계산값이 같고, 왼쪽이며, 첫 글자와 제목이 사이트 선에 선다
        expect(valuesOf(blog.h1!), `${path}: h1 values`).toEqual(valuesOf(site.title.h1!))
        expect(valuesOf(blog.lead!), `${path}: lead values`).toEqual(valuesOf(site.title.lead!))
        expect(['start', 'left']).toContain(blog.h1!.textAlign)
        expect(['start', 'left']).toContain(blog.lead!.textAlign)
        expect(near(blog.h1!.left, blog.footerNameLeft), `${path}: h1 x ${blog.h1!.left} vs footer ${blog.footerNameLeft}`).toBe(true)
        // 단추가 없다 — main 안의 링크는 하위 탭 넷뿐이고 단추는 0개
        await expect(page.locator('main button')).toHaveCount(0)
        await expect(page.locator('main a')).toHaveCount(4)
        // 본문 끝에서 바닥글까지도 사이트 화면과 같다
        expect(near(blog.bottomGap, site.space.bottomGap), `${path}: bottom gap ${blog.bottomGap} vs ${site.space.bottomGap}`).toBe(true)
        expect(near(blog.wrapPaddingBottom, site.space.wrapPaddingBottom), `${path}: column bottom padding`).toBe(true)
        // 내비 아래 첫 내용은 사이트 화면과 같은 자리
        expect(near(blog.firstContentTop, site.firstContentTop), `${path}: first content top ${blog.firstContentTop} vs ${site.firstContentTop}`).toBe(true)
      })
    }

    test('/search/: the search box and the tips stay when there are no posts', async ({ page }) => {
      const site = await measureSite(page)
      const blog = await measureBlog(page, '/search/')
      await expect(page.getByPlaceholder('검색어를 입력하세요...')).toBeVisible()
      await expect(page.getByRole('heading', { name: '검색 팁' })).toBeVisible()
      await expect(page.locator('main h1')).toHaveText('검색')
      expect(valuesOf(blog.h1!)).toEqual(valuesOf(site.title.h1!))
      expect(near(blog.h1!.left, blog.footerNameLeft)).toBe(true)
      // 팁 상자 안쪽 여백(25px)이 끝에 붙으므로 본문 끝 거리가 아니라 화면 칸의 아래 여백을 견준다
      expect(near(blog.wrapPaddingBottom, site.space.wrapPaddingBottom), `column bottom padding ${blog.wrapPaddingBottom} vs ${site.space.wrapPaddingBottom}`).toBe(true)
    })
  })
}
