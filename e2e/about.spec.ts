import { test, expect, type Page } from '@playwright/test'
import { lowContrast } from './helpers/contrast'
import { tabIntoBand } from './helpers/focus-reveal'

// 404 화면(app/not-found.tsx)에도 <h1>이 있다 — 응답 코드와 <h1>의 글자를 함께 본다.
// 띠가 없는 화면이라 제목은 화면에서 숨긴 h1 하나다 — 제목 구조는 지키고 띠의 문장은 화면에 없다.
test('/about/ answers 200 with one hidden h1 and no band', async ({ page }) => {
  const res = await page.goto('/about/')
  expect(res!.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('소개')
  await expect(page.getByRole('heading', { level: 1 })).toHaveClass(/\bsr-only\b/)
  await expect(page.locator('.page-band')).toHaveCount(0)
})

// 등장이 끝난 상태로 맞춘다: 천천히 끝까지 내려 모든 줄을 들이고, 맨 위로 돌아와 애니메이션 · 전환이 다 끝나기를 기다린다.
// 끝에서 「main에 숨은 글이 없다」를 단정한다 — 이 위에서 재는 시험(점 자리 · 대비 · 배치)이 반쯤 숨은 글자를 재고 공허하게 통과하거나 흔들리지 않게.
// 숨김은 바깥 래퍼가 쥘 수 있어 조상까지 올라가며 불투명도 곱과 clip-path를 본다(js-guard 시험과 같은 방식).
async function hiddenInMain(page: Page) {
  return page.evaluate(() => {
    const out: string[] = []
    for (const el of document.querySelectorAll<HTMLElement>('main *')) {
      if (!el.textContent?.trim() || el.closest('.sr-only')) continue
      let opacity = 1
      let clipped = false
      for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n)
        opacity *= parseFloat(cs.opacity)
        if (cs.clipPath !== 'none' && cs.clipPath !== 'inset(0px)') clipped = true
        // 떠오르는 중 · 아래로 밀린 채 남은 것. 끝난 애니메이션(fill both)은 `none` 대신 단위 행렬을 남긴다
        if (cs.transform !== 'none' && !new DOMMatrixReadOnly(cs.transform).isIdentity) clipped = true
      }
      if (opacity < 1 || clipped) out.push(`${el.tagName.toLowerCase()}.${el.className}`)
    }
    return out
  })
}
const finishAnimations = (page: Page) =>
  page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  )
// 하이드레이션 뒤(마운트가 아직 안 본 것을 닫은 뒤)를 기다린다. WebKit은 그릴 것이 적으면 rAF가 멈춰 폴링을 준다
const hydrated = (page: Page) => page.waitForFunction(() => (window as unknown as { __hydrated?: boolean }).__hydrated === true, undefined, { polling: 100 })
async function settle(page: Page) {
  await hydrated(page)
  // 모바일 WebKit은 휠 입력이 없다 — 모든 프로젝트에서 같은 스크롤을 scrollTo로 만든다
  await page.evaluate(async () => {
    const step = Math.max(200, innerHeight / 3)
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 60))
    }
    scrollTo(0, document.documentElement.scrollHeight)
    await new Promise((r) => setTimeout(r, 60))
    scrollTo(0, 0)
  })
  await expect(page.locator('main .history-row.is-in')).toHaveCount(14)
  await expect(page.locator('main .rise-in:not(.is-in), main .reveal:not(.is-in)')).toHaveCount(0)
  await finishAnimations(page)
  expect(await hiddenInMain(page)).toEqual([])
}

// 쪽이 열릴 때의 등장: 프로필 띠와 문장이 홈 첫 화면과 같은 CSS 애니메이션으로 떠오른다(하이드레이션을 기다리지 않는다).
// 차례는 사진 → 이름 → 간단 소개 → 링크 줄 → 문장(홈 첫 화면 낱말의 지연 차례), 마지막 시작 지연은 홈 첫 화면의 가장 긴 시작 지연(덧글)을 넘지 않는다.
const BAND = ['.about-photo', '.about-name', '.about-bio', '.about-links', '.about-statement']
const bandMotion = (page: Page) =>
  page.evaluate((sels) => sels.map((sel) => {
    const cs = getComputedStyle(document.querySelector(`main ${sel}`)!)
    return [cs.animationName, cs.animationDuration, cs.animationDelay]
  }), BAND)
test('the band and the statement rise in order as the page opens, never later than the home hero', async ({ page }) => {
  await page.goto('/')
  const heroLast = await page.locator('.hero-sub').evaluate((el) => parseFloat(getComputedStyle(el).animationDelay))
  expect(heroLast).toBeGreaterThan(0) // 양성 대조: 홈의 덧글은 늦게 시작한다
  await page.goto('/about/')
  await expect(page.locator('html')).toHaveClass(/\bjs\b/)
  expect(await bandMotion(page)).toEqual([
    ['rise-s', '0.52s', '0s'],
    ['rise-s', '0.52s', '0.09s'],
    ['rise-s', '0.52s', '0.17s'],
    ['rise-s', '0.52s', '0.24s'],
    ['rise-s', '0.52s', '0.3s'],
  ])
  expect(0.3).toBeLessThanOrEqual(heroLast)
})

// 스크롤 등장: 제목 「이력」은 가림, 줄은 글자만 떠오른다(홈과 같은 클래스 · 값). 이력은 첫 화면에 걸리므로 서버 HTML은 열린 채로 내고,
// 마운트 때 화면 아래로 완전히 벗어난 것만 닫는다 — 첫 화면의 줄(발동선과 화면 아래 끝 사이의 띠에 걸친 줄 포함)은 그대로 보이고, 아래 줄은 숨어서 아래로 밀린 채 기다린다.
// 맨 아래 줄은 들어온 뒤 첫 줄과 같은 지연으로 시작한다(차례는 함께 들어온 줄 사이에서만 매긴다).
const rowParts = (page: Page, n: number) =>
  page.locator('main .history-row').nth(n).evaluate((row) =>
    [...row.querySelectorAll('.rise-in')].map((el) => {
      const cs = getComputedStyle(el)
      return { opacity: cs.opacity, moved: cs.transform !== 'none', delay: cs.transitionDelay }
    }),
  )
test.describe('scroll reveal on the history', () => {
  test('rows already on the first screen stay shown, an unseen row waits hidden and lowered, the rail stays drawn', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/about/')
    await page.waitForLoadState('networkidle')
    const last = page.locator('main .history-row').last()
    await expect(last).not.toHaveClass(/\bis-in\b/) // 마운트가 닫았다
    const closed = await rowParts(page, 13)
    expect(closed).toHaveLength(3) // 기간 · 이름 · 설명 — 0개면 아래가 공허하다
    for (const p of closed) expect([p.opacity, p.moved]).toEqual(['0', true])
    const rail = await last.locator('.history-rail').evaluate((el) => {
      let o = 1
      for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity)
      return o
    })
    expect(rail).toBe(1)
    // 첫 화면(화면 아래 끝 위)에 걸린 제목과 줄은 닫히지 않았다
    const firstScreen = await page.evaluate(() => {
      const line = innerHeight
      const title = document.querySelector('#about-history-title')!
      const rows = [...document.querySelectorAll('main .history-row')].filter((r) => r.getBoundingClientRect().top < line)
      return {
        title: [title.getBoundingClientRect().top < line, title.className, getComputedStyle(title).clipPath],
        rows: rows.length,
        shown: rows.every((r) => r.classList.contains('is-in') && [...r.querySelectorAll('.rise-in')].every((p) => getComputedStyle(p).opacity === '1')),
      }
    })
    expect(firstScreen).toEqual({ title: [true, 'about-label reveal is-in', 'inset(0px)'], rows: firstScreen.rows, shown: true })
    expect(firstScreen.rows).toBeGreaterThan(0) // 첫 화면에 걸린 줄이 있다 — 0개면 위가 공허하다
  })

  // 발동선(화면 아래 끝에서 90px 위)과 화면 아래 끝 사이의 띠에 걸친 줄: 첫 그리기에서 보였으면 마운트 뒤에도 보인다(깜빡이지 않는다).
  // 화면 높이를 그 줄의 위끝 + 40px로 잡아 줄이 띠에 걸리게 하고, 번들을 붙잡은 채(마운트 전) 한 번, 풀고 하이드레이션 뒤 한 번 잰다.
  test('a row in the band under the trigger line stays shown through the mount', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/about/')
    const n = 4
    const top = await page.locator('main .history-row').nth(n).evaluate((r) => Math.round(r.getBoundingClientRect().top + scrollY))
    await page.setViewportSize({ width: 1440, height: top + 40 })
    const held: import('@playwright/test').Route[] = []
    let release = false
    await page.route(/\/_next\/static\/chunks\/.*\.js/, (route) => (release ? route.continue() : void held.push(route)))
    await page.goto('/about/', { waitUntil: 'domcontentloaded' })
    const state = () =>
      page.locator('main .history-row').nth(n).evaluate((row) => {
        const r = row.getBoundingClientRect()
        return {
          inBand: r.top >= innerHeight - 90 && r.top < innerHeight,
          open: row.classList.contains('is-in'),
          opacity: [...row.querySelectorAll('.rise-in')].map((p) => getComputedStyle(p).opacity),
        }
      })
    const before = await state()
    expect(held.length).toBeGreaterThan(0) // 마운트 전을 보았다
    await expect(page.locator('html')).toHaveClass(/\bjs\b/)
    release = true
    for (const r of held) await r.continue()
    await hydrated(page)
    await expect(page.locator('main .history-row').nth(n + 1)).not.toHaveClass(/\bis-in\b/) // 양성 대조: 마운트가 화면 밖 줄은 닫았다
    const after = await state()
    expect(before).toEqual({ inBand: true, open: true, opacity: before.opacity.map(() => '1') })
    expect(after).toEqual(before)
  })

  test('the last row starts with the same delay as the first, and every row rises to rest', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 560 }) // 이력 전체가 첫 화면 밖 — 첫 줄도 스크롤로 들어온다
    await page.goto('/about/')
    await page.waitForLoadState('networkidle')
    const first = page.locator('main .history-row').first()
    await expect(first).not.toHaveClass(/\bis-in\b/)
    await expect(page.locator('#about-history-title')).not.toHaveClass(/\bis-in\b/)
    expect(await page.locator('#about-history-title').evaluate((n) => getComputedStyle(n).clipPath)).toBe('inset(0px 0px 100%)') // 제목도 가려져 기다린다
    // 사람처럼 조금씩 내린다 — 한 걸음에 줄 하나 남짓. 첫 줄이 들어온 때의 지연을 그때 읽는다
    const delays = await page.evaluate(async () => {
      const rows = [...document.querySelectorAll('main .history-row')]
      const at: Record<number, string> = {}
      for (let y = 0; y <= document.documentElement.scrollHeight && Object.keys(at).length < rows.length; y += 60) {
        scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 40))
        rows.forEach((row, i) => {
          if (at[i] === undefined && row.classList.contains('is-in')) at[i] = getComputedStyle(row.querySelector('.rise-in')!).transitionDelay
        })
      }
      return at
    })
    expect(Object.keys(delays)).toHaveLength(14)
    expect(delays[0]).toBe('0.175s') // 홈의 줄 하나째(1 × 55ms + 120ms)
    expect(delays[13]).toBe(delays[0])
    await settle(page)
  })
})

// 낱말 링크(이메일 · 채널)와 「작업 →」: 누르는 자리 44px과 사이트의 초점 테두리(2px 실선)
test.describe('the word links', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  const ring = (page: Page, sel: string) =>
    page.locator(sel).evaluate((el) => {
      ;(el as HTMLElement).focus()
      return [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineWidth]
    })
  test('are 44px touch targets with the site focus ring', async ({ page }) => {
    await page.goto('/about/')
    await page.waitForLoadState('networkidle')
    const targets = ['main .about-links a[href^="mailto:"]', 'main .about-links a[target="_blank"]', 'main .history-more >> nth=0', 'main .history-more >> nth=1']
    await expect(page.locator('main .about-links a[target="_blank"]')).toHaveCount(1) // webServer.env의 GitHub 자리 주소
    await expect(page.locator('main .history-more')).toHaveCount(2)
    for (const sel of targets) {
      const box = (await page.locator(sel).boundingBox())!
      expect(box.height, sel).toBeGreaterThanOrEqual(44)
      // 브라우저 기본 링은 outline-style이 auto다
      expect(await ring(page, sel), sel).toEqual(['solid', '2px'])
    }
  })
})

// 그래프의 점은 그 줄 이름의 첫 줄 가운데에 선다 — 글자의 첫 줄 상자(Range)의 가운데와 점의 가운데를 견준다.
// 점은 CSS로만 붙는다: 폭이 바뀌어 줄바꿈이 달라져도, 글꼴이 대체 글꼴이어도 맞아야 한다.
// 실린 웹 글꼴(Pretendard) 면의 수 — 대체 글꼴 시험과 보통 시험을 가른다
const loadedWebFaces = (page: Page) => page.evaluate(() => [...document.fonts].filter((f) => /Pretendard/.test(f.family) && f.status === 'loaded').length)

async function dotOffsets(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('main .history-row')].map((row) => {
      const name = row.querySelector('.history-name')!
      const text = row.querySelector('.history-name__text')!
      const range = document.createRange()
      range.selectNodeContents(text)
      const first = range.getClientRects()[0]
      const dot = row.querySelector('.history-rail__dot')!.getBoundingClientRect()
      return {
        name: name.textContent!,
        off: Math.abs(dot.top + dot.height / 2 - (first.top + first.height / 2)),
        dotLeftOfName: dot.right < first.left,
        dotSize: [Math.round(dot.width), Math.round(dot.height)],
      }
    }),
  )
}
const expectAligned = (rows: Awaited<ReturnType<typeof dotOffsets>>) => {
  expect(rows).toHaveLength(14) // 0줄이면 아래가 공허하다
  for (const r of rows) {
    expect(r.off, `${r.name}: dot vs first line center`).toBeLessThanOrEqual(2)
    expect(r.dotLeftOfName, `${r.name}: dot sits in the rail`).toBe(true)
    expect(r.dotSize, `${r.name}: one dot size`).toEqual([10, 10])
  }
}

test.describe('history graph dots', () => {
  for (const width of [320, 390, 860, 861, 1440]) {
    test(`${width}px: every dot sits on the middle of its name's first line`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/about/')
      await page.evaluate(() => document.fonts.ready)
      expect(await loadedWebFaces(page)).toBeGreaterThan(0)
      await settle(page) // 떠오르는 중의 글자(아래로 밀린 상자)를 재지 않게
      expectAligned(await dotOffsets(page))
    })
  }

  test('they follow a width change without a reload', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/about/')
    await page.evaluate(() => document.fonts.ready)
    await settle(page)
    const wideLines = await page.locator('main .history-row').first().evaluate((r) => r.getBoundingClientRect().height)
    await page.setViewportSize({ width: 320, height: 800 })
    const narrowLines = await page.locator('main .history-row').first().evaluate((r) => r.getBoundingClientRect().height)
    expect(narrowLines).toBeGreaterThan(wideLines) // 좁은 폭에서 줄바꿈이 실제로 달라졌다
    expectAligned(await dotOffsets(page))
  })

  test('they hold with the fallback font (the web font never arrives)', async ({ page }) => {
    await page.route(/\/fonts\/pretendard\//, (route) => route.abort())
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/about/')
    await page.evaluate(() => document.fonts.ready)
    expect(await loadedWebFaces(page)).toBe(0)
    await settle(page)
    expectAligned(await dotOffsets(page))
  })

  // 선은 줄 상자 밖으로 길게 그려지고 줄 상자가 자른다 — 쪽이 그만큼 길어지면 안 된다
  test('the long rail lines do not lengthen the page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/about/')
    const past = await page.evaluate(() => document.documentElement.scrollHeight - (document.querySelector('footer')!.getBoundingClientRect().bottom + scrollY))
    expect(Math.abs(past)).toBeLessThanOrEqual(1)
  })
})

// 「이력」 제목은 프로필 띠의 이름과 같은 글자 단계다 — 크기 clamp(24px, 2.2vw, 30px) · 자간 -0.03em · 줄 높이 1.2, 굵기는 600.
// 자간과 줄 높이는 수로 견준다 — WebKit은 줄 높이를 28.800001px처럼 낸다
for (const [width, size, tracking, leading] of [
  [390, '24px', -0.72, 28.8],
  [1440, '30px', -0.9, 36],
] as const) {
  test(`${width}px: the history title is set at the name's type step`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about/')
    const title = page.getByRole('heading', { level: 2, name: '이력', exact: true })
    await expect(title).toHaveCount(1)
    const got = await title.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { size: cs.fontSize, tracking: parseFloat(cs.letterSpacing), leading: parseFloat(cs.lineHeight), weight: cs.fontWeight }
    })
    expect(got.size).toBe(size)
    expect(got.tracking).toBeCloseTo(tracking, 2)
    expect(got.leading).toBeCloseTo(leading, 2)
    expect(got.weight).toBe('600')
  })
}

// 그래프의 가로 모양: 줄마다 점이 선 자리(줄기 0 · 첫째 1 · 둘째 2)에 서고, 종류의 색을 띠고, 굽이 넷이 자리 사이를 잇는다.
// 기대값은 시안의 문법을 그대로 적는다 — 줄 순서는 위 단위 시험의 열네 줄과 같다.
const LANE = [2, 1, 2, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1]
const KIND_COLOR: Record<number, string> = {
  0: 'rgb(51, 140, 237)', // 개인
  1: 'rgb(51, 140, 237)',
  2: 'rgb(51, 140, 237)',
  3: 'rgb(0, 168, 136)', // 자격
  4: 'rgb(231, 102, 36)', // 교육
} // 회사와 프로젝트는 글자색(--ink)
// 굽이: 온도비치 가지가 줄기로 돌아옴 · 블로그 가지가 줄기에서 갈라짐 · 회사가 첫째 자리를 엶 · 마지막 프로젝트 아래에서 돌아옴
const BENDS: Record<number, [number, number]> = { 1: [0, 1], 2: [0, 2], 5: [0, 1], 13: [0, 1] }
for (const [width, lanePx] of [
  [390, [5, 23, 41]],
  [1440, [6, 28, 50]],
] as const) {
  test(`${width}px: dots stand on their lanes in their kind's color, and four bends join the lanes`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about/')
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll('main .history-row')].map((row) => {
        const r = row.getBoundingClientRect()
        const dotEl = row.querySelector('.history-rail__dot')!
        const d = dotEl.getBoundingClientRect()
        const cy = d.top + d.height / 2
        return {
          name: row.querySelector('.history-name')!.textContent!,
          x: d.left + d.width / 2 - r.left,
          color: getComputedStyle(dotEl).backgroundColor,
          ink: getComputedStyle(row.querySelector('.history-name')!).color,
          bends: [...row.querySelectorAll('.history-rail__bend')].map((el) => {
            const b = el.getBoundingClientRect()
            const cs = getComputedStyle(el)
            const shown = cs.display !== 'none' && cs.visibility === 'visible' && Number(cs.opacity) > 0 && b.width > 0 && b.height > 0
            return { shown, from: b.left - r.left, to: b.right - r.left, top: b.top - cy, h: b.height }
          }),
        }
      }),
    )
    expect(rows).toHaveLength(14)
    rows.forEach((row, i) => {
      expect(Math.abs(row.x - lanePx[LANE[i]]), `${row.name}: dot on lane ${LANE[i]}`).toBeLessThanOrEqual(1)
      expect(row.color, `${row.name}: dot color`).toBe(KIND_COLOR[i] ?? row.ink)
      const want = BENDS[i]
      expect(row.bends.length, `${row.name}: bends`).toBe(want ? 1 : 0)
      if (!want) return
      const b = row.bends[0]
      expect(b.shown, `${row.name}: bend is drawn`).toBe(true)
      expect(Math.abs(b.from - lanePx[want[0]]), `${row.name}: bend starts on lane ${want[0]}`).toBeLessThanOrEqual(1)
      expect(Math.abs(b.to - lanePx[want[1]]), `${row.name}: bend ends on lane ${want[1]}`).toBeLessThanOrEqual(1)
      expect(Math.abs(b.top), `${row.name}: bend leaves from the dot`).toBeLessThanOrEqual(1)
      expect(b.h, `${row.name}: bend height`).toBeGreaterThan(20)
    })
  })
}

// 넓은 화면은 기간이 이름 왼쪽 같은 줄, 좁은 화면은 꼬리표와 기간이 이름 위 한 줄로 올라간다
for (const [width, above] of [
  [390, true],
  [1440, false],
] as const) {
  test(`${width}px: the tag and the period sit ${above ? 'above' : 'left of'} the name`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about/')
    await settle(page)
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll('main .history-row')].map((row) => {
        const box = (sel: string) => row.querySelector(sel)?.getBoundingClientRect() ?? null
        return { name: box('.history-name')!, when: box('.history-when')!, kind: box('.history-kind') }
      }),
    )
    expect(rows).toHaveLength(14)
    for (const { name, when, kind } of rows) {
      for (const meta of kind ? [kind, when] : [when]) {
        if (above) expect(meta.bottom).toBeLessThanOrEqual(name.top + 1)
        else {
          expect(meta.right).toBeLessThanOrEqual(name.left)
          expect(meta.top).toBeLessThan(name.bottom) // 같은 줄
        }
      }
    }
  })
}

// 강제 색 모드는 배경으로 그린 선 · 점을 지우고 굽이만 남기며, 인쇄도 조각만 남긴다 — 장식은 통째로 감추고 글자와 꼬리표는 둔다.
// 글이 모두 보이는지는 숨김을 조상까지 올라가며 잰다: 강제 색 모드는 화면과 같아 등장이 끝난 뒤(settle), 인쇄는 스크롤 없이 곧바로(인쇄 규칙이 아직 안 본 줄도 연다).
for (const mode of ['forced colors', 'print'] as const) {
  test(`in ${mode} the graph is hidden whole and the words stay`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia(mode === 'print' ? { media: 'print' } : { forcedColors: 'active' })
    await page.goto('/about/')
    const rails = page.locator('main .history-rail')
    await expect(rails).toHaveCount(14)
    for (const r of await rails.all()) await expect(r).toBeHidden()
    await expect(page.locator('main .history-rail__bend')).toHaveCount(4)
    for (const b of await page.locator('main .history-rail__bend').all()) await expect(b).toBeHidden()
    for (const n of await page.locator('main .history-name').all()) await expect(n).toBeVisible()
    for (const k of await page.locator('main .history-kind').all()) await expect(k).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/\bjs\b/) // 숨김 규칙이 서는 쪽을 보았다
    if (mode === 'print') {
      await expect(page.locator('main .history-row:not(.is-in)').first()).toHaveCount(1) // 아직 안 본 줄이 있다 — 인쇄 규칙이 연다
      await finishAnimations(page)
      expect(await hiddenInMain(page)).toEqual([])
    } else await settle(page)
  })
}

// 쪽이 열릴 때의 등장은 CSS라 번들을 기다리지 않는다: 번들을 붙잡아 둔 채(html.js는 붙음) 띠와 문장이 끝까지 떠올라 보이고, 「이메일」은 메일 링크다.
// 숨김 안전 장치(3초)가 js를 떼기 전에 보아야 공허하지 않다 — 화면 단정 뒤에 js가 아직 붙어 있는지 본다.
test('before hydration the band and the statement finish rising and 이메일 is the mail link', async ({ page }) => {
  const held: import('@playwright/test').Route[] = []
  let release = false
  await page.route(/\/_next\/static\/chunks\/.*\.js/, (route) => (release ? route.continue() : void held.push(route)))
  await page.goto('/about/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('main .about-statement')).toHaveCount(1)
  await finishAnimations(page)
  const band = await page.evaluate((sels) =>
    sels.map((sel) => {
      let o = 1
      for (let n: Element | null = document.querySelector(`main ${sel}`); n && n !== document.body; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity)
      return [sel, o, getComputedStyle(document.querySelector(`main ${sel}`)!).animationName]
    }), BAND)
  expect(band).toEqual(BAND.map((sel) => [sel, 1, 'rise-s'])) // 애니메이션이 걸린 채 끝났다
  expect(await hiddenInMain(page)).toEqual([]) // 첫 화면에 걸린 이력도 번들을 기다리지 않는다 — 서버 HTML은 열린 채다
  const link = page.locator('main').getByRole('link', { name: '이메일', exact: true })
  await expect(link).toBeVisible()
  await expect(page.locator('main button')).toHaveCount(0)
  await expect(page.locator('html')).toHaveClass(/\bjs\b/) // 스크립트가 있는 쪽의 화면을 보았다
  expect(held.length).toBeGreaterThan(0) // 번들을 실제로 붙잡았다
  release = true
  for (const r of held) await r.continue()
  await page.waitForLoadState('networkidle')
  await expect(link).toBeVisible() // 하이드레이션 뒤에도 같은 링크 하나
  await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(1)
  await expect(page.locator('main button')).toHaveCount(0)
})

// 움직임 줄이기: 띠와 문장은 자리를 옮기지 않고 짧게 또렷해지기만 하고(홈 첫 화면과 같은 fade), 아직 안 본 줄도 아래로 밀려 있지 않다
test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })
  test('nothing on the about page moves, and everything ends shown', async ({ page }) => {
    await page.goto('/about/')
    await expect(page.locator('html')).toHaveClass(/\bjs\b/)
    expect(await bandMotion(page)).toEqual(BAND.map(() => ['fade', '0.3s', '0s']))
    await hydrated(page)
    // 한 번에 잰다 — 첫 화면의 줄은 하이드레이션 뒤에 들어오므로 하나씩 고르면 도중에 바뀐다
    const unseen = await page.evaluate(() => [...document.querySelectorAll('main .history-row:not(.is-in) .rise-in')].map((n) => getComputedStyle(n).transform))
    expect(unseen.length).toBeGreaterThan(0) // 아직 안 본 줄이 있다 — 0개면 아래가 공허하다
    expect(new Set(unseen)).toEqual(new Set(['none']))
    expect(await page.locator('#about-history-title').evaluate((n) => getComputedStyle(n).transitionDuration)).toBe('0s')
    await settle(page)
  })
})

// 등장 중에도 링크는 초점을 받고 눌린다 — 투명도와 자리 옮김은 누르는 자리를 막지 않는다
test.describe('links while rising', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test('the band links take focus and the pointer while the band rises', async ({ page }) => {
    await page.goto('/about/', { waitUntil: 'domcontentloaded' })
    for (const sel of ['main .about-links a[href^="mailto:"]', 'main .about-links a[target="_blank"]']) {
      const hit = await page.locator(sel).evaluate((el) => {
        const running = el.closest('.about-links')!.getAnimations().some((a) => a.playState === 'running')
        ;(el as HTMLElement).focus()
        const r = el.getBoundingClientRect()
        return { running, focused: document.activeElement === el, top: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('a') === el }
      })
      expect(hit, sel).toEqual({ running: true, focused: true, top: true })
    }
  })
  test('작업 → is pressed while its row rises', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 560 }) // 이력이 첫 화면 밖에 있게
    await page.goto('/about/')
    await page.waitForLoadState('networkidle')
    const row = page.locator('main .history-row', { has: page.locator('.history-more') }).first()
    await expect(row).not.toHaveClass(/\bis-in\b/) // 아직 안 본 줄이다 — 들어온 뒤의 줄이면 아래가 공허하다
    await row.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(row).toHaveClass(/\bis-in\b/)
    const link = row.locator('.history-more')
    const box = await link.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const moving = getComputedStyle(el.closest('.rise-in')!).transform !== 'none'
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, moving }
    })
    expect(box.moving).toBe(true) // 아직 떠오르는 중에 누른다
    await page.mouse.click(box.x, box.y)
    await expect(page).toHaveURL(/\/work\/homepage\/$/)
  })
  // 닫힌 줄의 링크가 화면 아래 끝 띠에 있으면 초점이 가도 스크롤이 없어 관찰자가 열지 않는다 — 초점이 들어오면 그 줄이 곧바로 열린다
  test('a closed row opens at once when its 작업 → takes keyboard focus in the band', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1440, height: 560 }) // 마운트 때 열네 줄이 모두 닫힌다
    await page.goto('/about/')
    await hydrated(page)
    const links = page.locator('main .history-row .history-more')
    await expect(links).toHaveCount(2)
    const got = await tabIntoBand(page, links.nth(1), browserName)
    expect(got).toEqual({ before: 0, after: 1, focused: true, scrolled: false })
  })
})

// 스크립트가 없어도 소개의 글은 모두 읽힌다 — 「이메일」은 메일 링크로 남고, 그래프는 그대로 선다.
// 대비 헬퍼는 누적 불투명도 0인 요소를 건너뛴다 — 스크립트를 꺼서 숨김이 걸리지 않은 상태로 모든 글자를 잰다.
// 내비 페이드인 도중에 재면 옅은 상태가 잡힌다 — 모션 줄이기로 연다.
test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' })
  test('every line shows, 이메일 is a mail link, and nothing is below 4.5:1', async ({ page }) => {
    await page.goto('/about/')
    await expect(page.getByRole('heading', { level: 2, name: '이력', exact: true })).toHaveCount(1) // 쪽이 다 그려졌다
    const main = page.locator('main')
    for (const sel of ['.about-photo img', '.about-name', '.about-bio', '.about-statement']) await expect(main.locator(sel)).toBeVisible()
    const rows = main.locator('.history-row')
    await expect(rows).toHaveCount(14)
    for (const row of await rows.all()) {
      await expect(row.locator('.history-when')).toBeVisible()
      await expect(row.locator('.history-name')).toBeVisible()
    }
    await expect(main.locator('.history-desc')).toHaveCount(12) // 설명 없는 줄: 블로그 · 자격
    for (const d of await main.locator('.history-desc').all()) await expect(d).toBeVisible()
    await expect(main.locator('.history-rail__dot')).toHaveCount(14)
    const mail = main.getByRole('link', { name: '이메일', exact: true })
    await expect(mail).toBeVisible()
    expect(await mail.getAttribute('href')).toMatch(/^mailto:/)
    await expect(main.locator('button')).toHaveCount(0)
    expect(await lowContrast(page)).toEqual([])
  })
})

// 스크립트를 켠 화면도 등장이 끝난 뒤 글자 대비를 잰다 — settle이 숨은 글이 없음을 먼저 단정하므로, 대비 헬퍼가 투명한 글을 건너뛰어 공허하게 통과하지 않는다
test.describe('with javascript', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test('every line shows and nothing is below 4.5:1 after the reveal', async ({ page }) => {
    await page.goto('/about/')
    await settle(page)
    expect(await lowContrast(page)).toEqual([])
  })
})
