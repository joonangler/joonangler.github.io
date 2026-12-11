import { test, expect, type Page } from '@playwright/test'

// 홈 「직접 만들어 운영하는 것」과 작업 목록의 카드 둘은 같은 크기 규칙을 따른다 — 같은 폭, 같은 행에서 같은 높이.
// (두 화면 사이의 높이는 작업 목록 카드에만 붙는 「직접 운영」 표시 한 줄만큼 다르다 — 그 한 줄은 두기로 했다.)
// 좁은 화면(860px 이하)은 한 줄에 카드 하나라 폭이 이미 같고, 높이는 억지로 맞추지 않는다.
const SCREENS = ['/', '/work/']

type Box = { w: number; h: number; panelW: number; panelH: number; top: number }

async function cardBoxes(page: Page): Promise<Box[]> {
  await page.evaluate(() => document.querySelectorAll('.work-card').forEach((c) => c.scrollIntoView()))
  return page.$$eval('.work-card', (els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect()
      const p = e.querySelector('.card-panel')!.getBoundingClientRect()
      return { w: r.width, h: r.height, panelW: p.width, panelH: p.height, top: r.top + scrollY }
    }),
  )
}

// 맞는 구현과 틀린 구현이 다른 결과를 내게 — 첫 카드 설명을 아주 길게 늘려 두 카드의 글 높이를 일부러 어긋나게 한다.
// 늘리지 않은 채로는 두 카드의 글 길이가 비슷해 「높이를 늘려 맞추는」 규칙이 없어도 같아 보일 수 있다.
async function lengthenFirstSummary(page: Page) {
  await page.locator('.work-card .card-meta p').first().evaluate((p) => {
    p.textContent = (p.textContent ?? '') + ' 문장을 길게 늘려 이 카드의 글이 다른 카드보다 훨씬 높아지게 한다.'.repeat(6)
  })
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.6

for (const width of [1440, 1024, 861]) {
  test.describe(`${width}px: two columns`, () => {
    test.use({ viewport: { width, height: 900 } })
    for (const path of SCREENS) {
      test(`${path}: two cards share one width and one height, even when one card's text is much longer`, async ({ page }) => {
        await page.goto(path)
        await expect(page.locator('.work-card')).toHaveCount(2) // 0개·1개면 아래가 아무것도 안 보고 통과한다
        await lengthenFirstSummary(page)
        const [a, b] = await cardBoxes(page)
        expect(near(a.top, b.top), '같은 행').toBe(true)
        expect(near(a.w, b.w), `폭 ${a.w} ${b.w}`).toBe(true)
        expect(near(a.h, b.h), `높이 ${a.h} ${b.h}`).toBe(true)
        expect(near(a.panelW, b.panelW) && near(a.panelH, b.panelH), '그림판').toBe(true)
        // 양성 대조: 늘린 글이 실제로 두 카드의 자연 높이를 어긋나게 했다 — 아래에서 둘째 카드의 글 높이가 첫째보다 한참 낮다
        const [textA, textB] = await page.$$eval('.work-card .card-meta', (els) => els.map((e) => e.getBoundingClientRect().height))
        expect(textA).toBeGreaterThan(textB + 40)
      })
    }
    test('home and the work list draw the same card width and picture size', async ({ page }) => {
      const sizes: Box[][] = []
      for (const path of SCREENS) {
        await page.goto(path)
        await expect(page.locator('.work-card')).toHaveCount(2)
        sizes.push(await cardBoxes(page))
      }
      for (const i of [0, 1]) {
        expect(near(sizes[0][i].w, sizes[1][i].w), `카드 ${i} 폭`).toBe(true)
        expect(near(sizes[0][i].panelH, sizes[1][i].panelH), `카드 ${i} 그림판 높이`).toBe(true)
      }
    })
  })
}

for (const width of [390, 768, 320]) {
  test.describe(`${width}px: one card per row`, () => {
    test.use({ viewport: { width, height: 900 } })
    test('home and the work list draw both cards at the same width, one per row', async ({ page }) => {
      const sizes: Box[][] = []
      for (const path of SCREENS) {
        await page.goto(path)
        await expect(page.locator('.work-card')).toHaveCount(2)
        sizes.push(await cardBoxes(page))
      }
      for (const boxes of sizes) {
        expect(near(boxes[0].w, boxes[1].w)).toBe(true)
        expect(boxes[1].top).toBeGreaterThan(boxes[0].top + boxes[0].h - 1) // 한 줄에 하나
      }
      for (const i of [0, 1]) expect(near(sizes[0][i].w, sizes[1][i].w) && near(sizes[0][i].panelH, sizes[1][i].panelH)).toBe(true)
    })
  })
}
