import { test } from '@playwright/test'

// 진단용(버림): 대체 글꼴 상태에서 345 · 360의 줄 수 · 내비 폭 · 각 글자 요소 폭 · 실제로 그린 글꼴(chromium만 CDP).
for (const fonts of ['web', 'fallback']) {
  for (const width of [345, 360, 800]) {
    test(`probe ${fonts} ${width}`, async ({ page, browserName }) => {
      await page.setViewportSize({ width, height: 800 })
      if (fonts === 'fallback') await page.route('**/fonts/pretendard/**', (route) => route.abort())
      await page.goto('/')
      await page.waitForLoadState('networkidle')
      await page.evaluate(() => document.fonts.ready)
      const r = await page.evaluate(() => {
        const navEl = document.querySelector('.site-nav')!
        const box = navEl.getBoundingClientRect()
        const parts = [navEl.querySelector('.site-nav__name')!, ...navEl.querySelectorAll('.site-nav__tab')]
        const rects = parts.map((el) => el.getBoundingClientRect())
        return {
          navWidth: +box.width.toFixed(2),
          rows: new Set(rects.map((x) => Math.round((x.top + x.bottom) / 2))).size,
          parts: parts.map((el, i) => `${(el.textContent ?? '').trim()}:${rects[i].width.toFixed(1)}`),
          text: parts.map((el) => (el.textContent ?? '').trim()),
        }
      })
      let platform: unknown = 'n/a(non-chromium)'
      if (browserName === 'chromium') {
        const client = await page.context().newCDPSession(page)
        await client.send('DOM.enable')
        await client.send('CSS.enable')
        const { root } = await client.send('DOM.getDocument', { depth: 0 })
        const out: Record<string, unknown> = {}
        for (const sel of ['.site-nav__name', '.site-nav__tab']) {
          const { nodeId } = await client.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel })
          const res = await client.send('CSS.getPlatformFontsForNode', { nodeId })
          out[sel] = res.fonts.map((f) => `${f.familyName}|${f.postScriptName}|glyphs=${f.glyphCount}`)
        }
        platform = out
      }
      console.log(`PROBE ${browserName} ${fonts} ${width} ${JSON.stringify({ ...r, platform })}`)
    })
  }
}
