# 홈페이지 둘째 묶음 — 작업 목록과 사례 페이지 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 설계 §14 순서의 둘째 — `/work/` 목록과 `/work/<slug>/` 사례 페이지를 만들고, 온도비치 사례를 문안과 캡처로 채우고, 작업 탭을 켠다. 「이 홈페이지」 사례는 마지막 작업으로 떼어 다른 묶음이 다 들어간 뒤에 싣는다.

**Architecture:** 작업 자료는 첫 묶음 그대로 항목 하나가 `content/work/<slug>.mdx` 하나다. frontmatter에 칸을 더하고(`why`·`role`·`stack`·`shots`), 본문 MDX가 사례의 「무엇」이다 — 서비스 자료의 본문이 「이런 일을 합니다」인 것과 같은 짝이다. 화면은 첫 묶음의 조각을 다시 쓴다: 낮은 띠 머리 `PageBand`, 카드 `WorkCard`, 구역 틀(서비스별 페이지의 `Block`을 `components/site/`로 옮겨 함께 쓴다), 본문 렌더러 `mdxComponents`. 작업으로 가는 링크 다섯 곳은 이미 `isNavReady('work')` 한 값에 묶여 있어, 그 값을 켜는 작업 하나가 다섯을 함께 연다.

**Tech Stack:** Next.js 16 App Router 정적 export · React 19 · TypeScript · Tailwind 4 · gray-matter · next-mdx-remote · vitest(jsdom) · Playwright(로컬, chromium) · macOS `sips`(캡처 줄이기, 저장소 의존성 아님).

**Spec:** `docs/superpowers/specs/2026-11-13-homepage-design.md`(추린 판). 이 묶음의 요건은 §7, 내비는 §4, 색·서체·접근성은 §12, 내용 자료는 §13, 검증은 §15, 맡긴 것은 §16. 첫 묶음 계획 `docs/superpowers/plans/2026-11-13-homepage-1-skeleton-home-services.md`의 「Global Constraints」와 「맡긴 것의 선택」을 그대로 이어받는다. 넷째 묶음 계획의 e2e 규칙(fixtures 고정, 변이로 실패 보이기)도 따른다.

---

## 0. 조사에서 나온 사실 (release/homepage 머리 72a7764, 2026-12-11)

「지금 무엇이다」는 그 머리에서 Node 24로 돌린 운영 빌드(`npm run build:production`, 실제 `content/`)의 결과와 코드다.

| 볼 것 | 지금 (실측) |
|---|---|
| 작업 자료의 틀 | `lib/work.ts`가 주는 칸은 `slug`·`title`·`summary`·`kind`(`own`·`client`)·`order`·`cover`·`coverAlt`·`url?`·`body` 아홉이다. 함수는 `getAllWork()`와 `workKindLabel()` 둘. `getWorkBySlug`는 없다. `title`·`summary`·`cover`·`coverAlt`가 비거나 `kind`·`order`가 틀리면 파일 이름과 함께 던진다. 폴더는 `WORK_DIR` 또는 `content/work` |
| 온도비치 자료 | `content/work/ondobeach.mdx`는 frontmatter만 있고 본문이 없다. `summary`는 첫 묶음의 자리 문안 「해수욕장과 해양 관측소의 수온을 지도 한 장에 모은 서비스」, `coverAlt` 「온도비치 첫 화면」, `url` `https://ondobeach.com` |
| 임시 표시 | 그 파일에 `provisional: true`가 있지만 `lib/work.ts`는 이 칸을 읽지 않는다. 화면과 빌드에 하는 일이 없다 — `out/` 안의 HTML에서 `provisional`은 0건. 공개 전 `grep -rn "provisional: true" content/`에 잡히는 표시일 뿐이다 |
| 캡처 | `public/work/ondobeach/home.jpg` 하나, 1440×900, 329,111B. 첫 묶음이 원본 `01-home-desktop-1440x900.png`를 `sips` JPEG 품질 82로 만든 것이고, 같은 명령으로 다시 만들면 바이트 수가 같다 |
| 작업 탭 | `lib/site.ts`의 `NAV_ITEMS`에서 `work`의 `ready: false`. 운영 빌드의 `/`에서 내비 탭은 서비스·블로그·문의 셋 |
| 작업으로 잇는 자리 | 코드에 **다섯**, 모두 `ready` 한 값에 묶여 있다: 내비 탭(`SiteNav`, `getNavItems`), 바닥 링크(`SiteFooter`, `getNavItems`), 홈 작업 카드의 링크와 「작업 전체 보기」(`HomeWork`, `isNavReady`), 서비스별 페이지 「관련 작업」 카드의 링크(`ServiceSections`, `isNavReady`). 운영 빌드의 HTML에서 `href="/work`는 0건 — 지금은 다섯 다 꺼져 있다 |
| 홈 카드 | 홈 작업 카드에는 「직접 운영」 표시가 없다(구역 제목 「직접 만들어 운영하는 것」이 같은 말을 해서 일부러 뺐다 — `HomeWork.test.tsx`). 서비스별 페이지 「관련 작업」 카드에는 있다(`out/services/web-app-fix/index.html`의 `card-tag` 「직접 운영」) |
| 다시 쓸 것 | 낮은 띠 `PageBand({ title, lead })`(높이 `max(40svh, 280px)`, `<h1>`과 한 문장) · `WorkCard({ work, href?, wide?, label? })`(판 16:10, `object-fit: cover`, 좌상단 기준, 캡처 크기 1440×900을 상수로 단다, `href`가 없으면 `div`, 올림은 `(hover: hover) and (pointer: fine)`에서만 고리와 캡처 1.03배) · `.works`·`.works--single`(작업 하나면 넓은 카드 한 장) · 서비스별 페이지의 `Block`(제목 `Reveal`과 본문) · 본문 `.prose`와 `mdxComponents` |
| 그림을 싣는 방법 | `next/image`를 쓰지 않는다(정적 export라 이점이 없다). `<img loading="lazy" decoding="async" width height>`를 직접 단다. 줄이는 도구는 macOS `sips`(첫 묶음). `sharp`는 `next`가 끌고 온 간접 의존성(0.35.5)이라 직접 쓰지 않는다 |
| 사이트맵 | `next-sitemap`이 `out/`의 모든 쪽을 넣는다. 블로그 밖 쪽은 기본값 `weekly`·`0.7`(실측: `/services/`, `/services/web-app-fix/`). 새 `/work/`·`/work/<slug>/`도 손대지 않고 같은 값으로 들어간다 |
| 주소 점검 | `npm run check:routes`는 `/posts`·`/series`·`/tags`·`/search` 접두어만 대조한다(`scripts/route-snapshot.mjs`의 `BLOG_PATH`). `/work/`는 잡히지도 깨지도 않는다 — 새 주소는 사이트맵 grep으로 따로 본다 |
| 폴더 겹침 | 정적 출력에서 `public/work/ondobeach/home.jpg`와 새 쪽 `out/work/ondobeach/index.html`이 한 폴더에 놓인다. `public/work/` 아래에 `index.html`이라는 파일을 두지 않는 한 부딪치지 않는다 |
| e2e의 작업 자료 | `playwright.config.ts`의 `webServer.env`는 글(`POSTS_DIR`)만 fixtures로 고정하고 `WORK_DIR`은 주지 않는다 — e2e는 실제 `content/work`를 읽는다. 서비스 e2e도 실제 `/services/web-app-fix/`를 연다 |
| 원본 캡처 여섯 (브리프가 넘긴다) | `01-home-desktop` 1440×900 630,525B · `02-home-square` 1200×1200 660,299B · `03-region-busan-desktop` 1440×900 141,763B · `04-beach-haeundae-desktop-detail` 1440×900 144,108B · `05-beach-haeundae-mobile-top` 780×850 37,066B · `06-home-mobile` **780×1688**(이름은 390×844, 2배 밀도) 1,091,350B. 모두 PNG |
| 404 화면 | `app/not-found.tsx`에 `<h1>` 「페이지를 찾을 수 없습니다」가 있다. 없는 주소를 연 e2e도 `<h1>`이 보이고 가로로 넘치지 않으므로, 「`<h1>`이 보인다」만 단정하는 시험은 쪽이 없어도 통과한다 |
| 한 줄 꼴 YAML의 쉼표 | frontmatter의 `- { …, alt: 가 — 나, 다 }`는 gray-matter가 `alt: "가 — 나"`와 값 `null`인 키 `다`로 읽는다(실측). 블록 꼴(`alt: 가 — 나, 다`)이나 따옴표로 감싼 값은 통째로 읽는다 |
| 대비 헬퍼 | `e2e/helpers/contrast.ts`는 누적 불투명도 0인 요소, 화면에서만 숨긴 것, `aria-hidden`, 캔버스를 건너뛴다 — 스크롤 등장 전의 요소는 재지 않는다 |
| 좁은 폭의 격자 | `app/globals.css`의 `@media (max-width: 860px) { .works, .svc-grid { grid-template-columns: 1fr } }`가 `.works--single`보다 뒤에 있어 860px 이하에서는 그쪽이 이긴다 |
| 게이트 | 이 머리에서 Node 24.24.0으로 rc 0(린트 오류 0·경고 14, 시험 50파일 501건) |

---

## 1. 맡긴 것의 선택

### 1-1. 목록 카드와 사례 페이지의 구역 짜임 (설계 §7)

| 자리 | 고른 것 | 까닭 |
|---|---|---|
| `/work/` | `PageBand`(제목 「작업」, 한 문장 `WORK_PAGE.lead`) → 화면에서만 숨긴 `<h2>` 「작업 목록」 → 카드 격자. 카드는 `WorkCard`에 `href`=`/work/<slug>/`, `label`=`workKindLabel(kind)`, 작업이 하나면 `wide` | 설계 §7의 요소(화면 캡처·이름·한 줄·표시)를 `WorkCard`가 이미 다 그린다. 서비스 목록과 같은 머리·격자라 새 짜임이 없다 |
| 목록 카드의 등장 | 스크롤 등장(`Reveal`)을 걸지 않고, 캡처를 `loading="eager"`로 | 띠 바로 아래라 첫 화면 안이다. 첫 화면 안의 `.js` 숨김은 휴대폰 LCP를 하이드레이션까지 민다(서비스 목록이 같은 까닭으로 걸지 않았다) |
| `/work/<slug>/` 머리 | `PageBand`에 선택 칸 `kicker`를 더해 「직접 운영」을 제목 위에 단다. 제목은 작업 이름, 한 문장은 `summary`(문안의 「한 줄」). **설계 글에서 벗어난 선택이다** — 설계의 낮은 띠는 「제목과 한 문장」이다. `kicker`는 선택 칸이라 넘기지 않는 다른 화면의 띠(서비스 목록·문의·작업 목록·소개)는 마크업이 바뀌지 않는다 | 문안의 「표시」 칸은 사례에도 있고, 고객에게 납품한 작업처럼 읽히지 않게 막는 것이 이 표시와 첫 문장이다. 띠에 두면 첫 화면에서 함께 읽힌다. 사용자의 화면 검토 거리로 둔다(§1-8) |
| 사례의 구역 차례 | 무엇 → 왜 → 맡은 범위 → 화면 → 쓴 기술 → 주소. 각 구역은 `Block`(제목 `<h2>`). 「주소」는 `url`이 있을 때만. 드러남 효과는 구역 제목(`Reveal kind="title"`)과 「화면」의 그림마다(`Reveal kind="rise"`)에만 건다. 본문 문단·기술 목록·주소에는 걸지 않는다 | 설계 §7이 적은 차례(무엇을 왜 만들었는지, 맡은 범위, 화면 캡처, 쓴 기술, 서비스 주소) 그대로다. 서비스별 페이지의 구역과 같은 효과다. 캡처를 위로 올리는 짜임은 사용자가 화면을 본 뒤에 정할 거리로 남긴다(§1-8) |
| 「화면」 구역 | 캡처마다 `<figure>` 하나, 넓은 캡처는 본문 폭 전체(최대 1320px), 세로 캡처(높이 > 폭)는 `width: min(320px, 100%)`. 판과 같은 16px 둥글기와 `outline: 1px solid var(--img-outline)`. 캡션은 두지 않는다 | 캡션 문장은 문안에 없다. 대체 글이 내용을 말한다. 휴대폰 캡처(640×1385)를 본문 폭 1320px으로 늘리면 세로 약 2,857px(1320×1385/640)이 된다 |
| 「쓴 기술」 | `<ul role="list">`에 낱말 하나씩, 줄 바꿈은 `flex-wrap`, 알약 모양을 쓰지 않는다 | 알약은 내비 탭의 모양이라 누를 수 있는 것처럼 읽힌다 |
| 「주소」 | `<a href={url}>` 글자는 `workHost(url)`(`https://ondobeach.com` → `ondobeach.com`, 문안의 「주소」 칸과 같다). 같은 탭에서 열고 `target`을 달지 않는다 | 새 창 안내 문구가 문안에 없다. 밑줄로 링크임을 보인다(설계 §8의 본문 링크와 같다) |
| 사례 끝의 문의 한 줄 | 두지 않는다 | 설계 §7의 요소에 없다. 서비스별 페이지와 맞출지는 사용자의 화면 검토 거리로 적는다 |

### 1-2. 문안 표의 행 → 작업 자료의 칸

| 문안 §3의 칸 | 자료의 칸 | 화면 |
|---|---|---|
| 한 줄 | frontmatter `summary` | 목록 카드·홈 카드의 한 줄, 사례 띠의 한 문장, 사례의 메타 설명 |
| 표시 「직접 운영」 | frontmatter `kind: own` | `workKindLabel` → 목록 카드의 `card-tag`, 사례 띠의 `kicker` |
| 무엇 | **본문 MDX** | 「무엇」 구역(`.prose`) |
| 왜 | frontmatter `why` | 「왜」 구역의 문단 하나 |
| 맡은 범위 | frontmatter `role` | 「맡은 범위」 구역의 문단 하나 |
| 쓴 기술 | frontmatter `stack: string[]` | 「쓴 기술」 목록 |
| 주소 | frontmatter `url: https://ondobeach.com` | 「주소」 구역, 글자는 `ondobeach.com` |
| 화면 | frontmatter `shots`(§1-3) | 「화면」 구역 |

까닭: 「무엇」은 이 사례에서 가장 긴 글이고 서비스 자료의 본문(「이런 일을 합니다」)과 같은 자리에 둔다. 「왜」와 「맡은 범위」는 실제 화면을 보고 다시 검토할 두 문장이라(§1-7) 각자 이름 있는 칸에 따로 둔다 — 고칠 곳이 파일 안에서 한눈에 보인다.

### 1-3. 캡처 — 고르기, 줄이기, 대체 글

| 원본 | 쓰는 곳 | 저장소 파일 | 줄이는 명령 | 크기 (2026-12-11 실측) |
|---|---|---|---|---|
| `01-home-desktop` | 카드(목록·홈·관련 작업)와 사례 「화면」 첫 장 | `public/work/ondobeach/home.jpg` (있음, 그대로) | 첫 묶음과 같음 | 1440×900, 329,111B |
| `03-region-busan-desktop` | 사례 「화면」 둘째 | `public/work/ondobeach/region.jpg` | `sips -s format jpeg -s formatOptions 82 <원본> --out <파일>` | 1440×900, 120,806B |
| `04-beach-haeundae-desktop-detail` | 사례 「화면」 셋째 | `public/work/ondobeach/beach.jpg` | 위와 같음 | 1440×900, 121,251B |
| `06-home-mobile` | 사례 「화면」 넷째(세로) | `public/work/ondobeach/phone.jpg` | `sips --resampleWidth 640 -s format jpeg -s formatOptions 82 <원본> --out <파일>` | 640×1385, 301,439B |
| `02-home-square` | 쓰지 않는다 | — | — | 01과 같은 화면을 정사각으로 뜬 것이라 겹친다 |
| `05-beach-haeundae-mobile-top` | 쓰지 않는다 | — | — | 위가 잘린 조각이고 아래 절반이 빈 바탕이다 |

- 목표 크기: 파일마다 **340,000B 이하**(첫 묶음의 상한, 글자와 지도 선이 든 캡처라 품질 82와 폭을 지킨다). 사례 페이지의 캡처 넷은 합계 872,607B이고 모두 첫 화면 밖이라 `loading="lazy"`다.
- 휴대폰 캡처를 640px 폭으로 줄이는 까닭: 화면에 320px 폭으로 그리므로 2배 밀도면 640px이면 된다. 원본 폭(780px) 그대로는 421,911B로 상한을 넘는다.
- `sips`의 바이트 수는 macOS 판에 따라 조금 다를 수 있다. 판정은 상한(340,000B)과 `sips -g pixelWidth -g pixelHeight`의 크기다.
- 대체 글(문안 정본에 없는 글자라 구현 브리프에서 확인받는다 — §1-11). 쉼표가 들어 있으므로 frontmatter에서는 반드시 따옴표로 감싼다(Task 1 — 한 줄 꼴 `{ … }` 안의 쉼표는 YAML이 칸 구분으로 읽어 대체 글이 첫 쉼표에서 끊긴다. 저장소의 gray-matter로 실측):
  - `home.jpg`(사례): 「온도비치 첫 화면 — 한반도 연안의 수온을 색으로 칠한 지도, 왼쪽의 지역 목록, 아래쪽의 날짜별 예보 막대」. 카드에서는 지금의 `coverAlt` 「온도비치 첫 화면」을 그대로 둔다(카드는 링크라 대체 글이 링크 이름에 들어간다. 길면 이름이 길어진다).
  - `region.jpg`: 「부산광역시 페이지 — 시군구 목록, 지역 설명, 해수욕장마다의 수온」
  - `beach.jpg`: 「해운대해수욕장 상세 — 지점 설명, 최근 7일 수온 막대그래프, 활동별 해석, 주변 지점의 수온」
  - `phone.jpg`: 「휴대폰에서 본 온도비치 첫 화면 — 수온 지도와 예보 시간 막대」

### 1-4. 「직접 운영」 표시를 그리는 방법

첫 묶음의 `.card-tag`(14px, 보조 글자 `--ink-2`, 제목 위 한 줄)를 목록 카드에 그대로 쓰고, 사례 띠의 `kicker`도 같은 크기와 색으로 그린다. 까닭: 같은 표시가 서비스별 페이지 「관련 작업」 카드에 이미 이 모양으로 나가 있다 — 한 사이트에서 한 표시는 한 모양이다. 알약이나 테두리를 두르면 내비 탭과 같은 모양이 되어 누를 수 있는 것처럼 읽힌다. 강조색은 없다(설계 §12-1). 「의뢰 작업」도 같은 모양이고 글자만 다르다.

### 1-5. 작업 탭을 켜는 시점과 홈에서 잇는 자리

- **켜는 시점: 목록과 사례 페이지가 빌드에 서는 작업(Task 2·3) 뒤, 같은 브리프의 Task 4.** `ready` 한 값이 다섯 자리(§0)를 함께 연다. 페이지보다 먼저 켜면 모으는 브랜치의 빌드에 404로 가는 링크가 생긴다.
- **홈에서 잇는 자리는 새로 만들지 않는다.** `HomeWork`가 이미 켜지면 카드를 `/work/<slug>/`로, 「작업 전체 보기」를 `/work/`로 잇는다(첫 묶음이 만들어 둠). 홈 카드에는 「직접 운영」 표시를 계속 달지 않는다(§0 「홈 카드」의 까닭 그대로).

### 1-6. 「이 홈페이지」 사례 — 맨 끝으로 뗀다

- **Task 6, 브리프 2b.** 이 계획의 다른 작업과 떨어져, 이 계획 밖의 다른 묶음과 손질이 모으는 브랜치에 다 들어간 **뒤**에 한다(서비스 화면의 내용도 다른 작업에서 바뀐다 — 캡처가 공개될 화면과 같아야 한다). 설계 §7: 캡처가 준비되기 전에는 카드를 내지 않는다. 캡처는 다른 묶음이 다 들어간 빌드에서 뜬다.
- **시작 조건** (셋 다 있어야 브리프를 연다):
  1. 캡처할 화면 — 모으는 브랜치의 운영 빌드에서, `prefers-reduced-motion: reduce`로(점이 첫 모양에 모인 정지 화면이라 매번 같다): ① 홈 첫 화면 1440×900(카드와 사례 첫 장, `cover`는 1440×900이어야 한다 — `WorkCard`의 상수) ② 홈 첫 화면 휴대폰 390×844 2배 밀도(→ 640px 폭) ③ 소개 1440×900 ④ 블로그 글 화면 1440×900 — 게시된 글이 1편 이상일 때만. 0편이면 ④를 빼고 셋으로 간다(빈 목록을 사례로 싣지 않는다).
  2. 문안 — 한 줄·무엇·왜·맡은 범위·쓴 기술, 그리고 `url`을 둘지(사이트 자신이라 「주소」 구역을 뺄 수 있다). 문안 정본 §4가 「캡처 때 쓴다」고 적었다. 확인된 문안이 브리프에 실려 와야 한다.
  3. 대체 글 넷(또는 셋).
- **그 전까지 목록이 서는 모양:** `/work/`는 온도비치 넓은 카드 한 장(`works--single`), 홈의 「직접 만들어 운영하는 것」도 한 장, 서비스별 「관련 작업」도 그대로다. 자리만 잡은 카드는 내지 않는다(설계 §5-4). 이 모양은 Task 2의 시험이 사례 하나로 단정한다.

### 1-7. 임시 표시를 떼는 때

- 구현(Task 1)은 `content/work/ondobeach.mdx`의 `provisional: true`를 **남긴다.** 「왜」와 「맡은 범위」 두 문장은 실제 화면을 보고 다시 검토하기로 한 문장이다. 표시는 파일 하나에 하나라, 두 칸이 검토 전인 동안 파일은 임시다.
- **떼는 때와 주인: 사용자가 Task 5의 검토용 캡처(§1-8)를 보고 답한 뒤, 브리프 2b의 PR(Task 6 Step 6)에서 뗀다.** 검토에서 문장이 바뀌면 같은 PR에서 고친다. 늦어도 공개 전 확인(`grep -rn "provisional: true" content/`가 빈 것)에서 걸린다.
- 이 차례면 「임시 표시를 뗀다」와 「두 문장은 사용자 검토 전」이 부딪치지 않는다 — 떼는 것이 검토 뒤에 온다. `provisional`은 화면과 빌드에 아무 일도 하지 않으므로(§0) 남겨 둔 동안 화면에 차이가 없다.

### 1-8. 사용자가 두 문장을 화면으로 검토하는 캡처 (Task 5)

- 화면 폭 **390**(휴대폰, 높이 844, 2배 밀도)과 **1440**(데스크톱, 높이 900) 둘. 뜨는 것: `/work/ondobeach/` 쪽 전체, 그 쪽의 「왜」·「맡은 범위」 두 구역만 잘라 낸 것, `/work/` 첫 화면. 쪽 전체는 끝까지 스크롤해 스크롤 등장이 다 드러난 뒤에 뜬다(드러나기 전에 뜨면 아래 구역이 비어 보인다). 잘라 낸 것은 떠 있는 내비를 숨기고 뜬다(숨기지 않으면 내비가 글을 덮는다).
- 뜨는 명령은 Task 5 Step 6에 있다(이 저장소의 `@playwright/test`로 서비스별 페이지에 같은 방식을 돌려 확인했다).
- 파일 이름: `work-ondobeach-390-full.png`, `work-ondobeach-1440-full.png`, `work-ondobeach-390-why-role.png`, `work-ondobeach-1440-why-role.png`, `work-list-390.png`, `work-list-1440.png`. 자리는 **구현 브리프가 정하는 저장소 밖의 폴더**다. 저장소에 커밋하지 않는다.
- 캡처와 함께 사용자에게 넘길 것: 두 문장의 지금 글자와 고칠 곳을 적어 달라는 요청, 그리고 검토 거리 넷 — ① 캡처를 위로 올릴지 ② 사례 끝에 문의 한 줄을 둘지(§1-1) ③ 띠 위의 「직접 운영」 표시(설계의 띠 글에서 벗어난 선택, §1-1) ④ 띠의 한 문장(문안 「한 줄」)과 「무엇」의 첫 문장이 거의 같은 말(「해수욕장과 해양 관측소의 수온을 지도 한 장에 모아…」)로 잇달아 나오는 것.

### 1-9. 구현을 브리프 몇 개로

**브리프 둘.**

| 브리프 | 작업 | 의존 |
|---|---|---|
| **2a 작업 화면** | Task 1~5 (자료와 온도비치 내용, 목록, 사례, 탭 켜기, 검증과 검토용 캡처) | 첫 묶음·넷째 묶음(모으는 브랜치에 있음). `WORK_PAGE.lead` 문장(§1-11) |
| **2b 이 홈페이지 사례** | Task 6 | 2a, 그리고 §1-6의 시작 조건 셋. 이 계획 밖의 다른 묶음과 손질이 다 들어간 뒤, 사용자의 실기기 확인 앞. 온도비치 두 문장의 사용자 검토 답(§1-7) |

2a의 다섯 작업은 Task 1의 자료 칸을 2·3이 쓰고 4가 2·3의 쪽을 열어 차례로 돈다. 한 브리프로 묶는 까닭은 고치는 파일이 겹치고(`components/site/Card.tsx`·`app/globals.css`·e2e 목록) 쪽 수가 둘뿐이기 때문이다.

### 1-10. 서비스 내용과 닿는 곳

- 설계 §7의 작업 화면에는 서비스로 가는 자리가 **없다.** 사례의 「주소」는 그 작업 자신의 주소(`ondobeach.com`)다. 서비스 화면의 내용은 다른 작업에서 바뀐다. 작업 화면은 그 내용(가격·카드 문장·서비스 본문)에 기대지 않는다.
- 이 계획이 서비스 화면의 파일이나 글자에 닿는 곳은 **셋**이고, 셋 다 작업 쪽 값만 바꾼다:
  1. **Task 1** — 온도비치 `summary`가 문안 「한 줄」로 바뀌어, 서비스별 페이지 「관련 작업」 카드(와 홈 카드)의 한 줄 글자가 바뀐다. 서비스 파일은 고치지 않는다.
  2. **Task 3** — `Block`을 `components/services/ServiceSections.tsx`에서 `components/site/Block.tsx`로 옮기고 `ServiceSections`가 가져다 쓴다. 마크업과 클래스는 그대로이고 `ServiceDetail` 시험이 그대로 통과해야 한다.
  3. **Task 4** — 작업 탭을 켜면 「관련 작업」 카드가 `/work/ondobeach/`로 가는 링크가 된다(`ServiceSections`가 `isNavReady('work')`를 읽는다).
- 「관련 작업」 카드를 고르는 것은 서비스 자료의 `related`(지금 `web-app-fix.mdx`의 `['ondobeach']`)다. 서비스 쪽이 바뀌어 그 카드가 사라져도 작업 화면에는 남는 링크가 없다. 이 계획은 서비스 자료(`content/services/`)를 고치지 않는다.

### 1-11. 문안 정본에 없는데 화면에 필요한 글자

| 자리 | 처리 |
|---|---|
| `/work/` 띠의 한 문장(`WORK_PAGE.lead`) — 화면의 띠 글자이자 `/work/`의 메타 설명 | **지어 쓰지 않는다.** 구현 브리프가 싣는 값이다(확인된 문장). 띠의 한 문장은 필수 칸으로 둔다 — 한 문장을 선택으로 바꾸지 않는다(사례 띠의 `kicker`는 칸을 하나 더하는 것이고 한 문장의 자리는 그대로다, §1-1). 실리지 않으면 2a는 Task 2에서 멈추고 묻는다 |
| 사례 구역 제목 여섯(무엇·왜·맡은 범위·화면·쓴 기술·주소) | 문안 §3 표의 칸 이름을 그대로 쓴다. 새 문장은 아니지만 화면 글자가 되므로 구현 브리프에서 확인받는다 |
| 캡처 대체 글 넷(§1-3) | 계획이 초안을 적었다. 구현 브리프에서 확인받는다 |
| 화면에서만 숨긴 `<h2>` 「작업 목록」 | 서비스 목록의 「서비스 목록」과 같은 꼴이다. 구현 브리프에서 확인받는다 |
| 「직접 운영」, 「작업」, 「작업 전체 보기」, 작업 이름, 한 줄, 주소 글자 | 문안·설계·첫 묶음에 있다. 새 글자 아님 |

---

## Global Constraints

- 첫 묶음 계획의 「Global Constraints」를 모두 따른다. 아래는 이 묶음에서 자주 걸리는 것을 옮긴 것이다.
- 게이트는 **Node 24**: `npm ci && npm run lint && npm run type-check && npm run test:run && npm run build:production`.
- 브랜치: `release/homepage`에서 딴 `feat/homepage-2a-…`·`feat/homepage-2b-…` → `release/homepage`로 PR → CI `test` 초록. **`main`으로 PR을 열지 않는다. `main`·`release/homepage` 직접 푸시 금지.** 병합·배포·Actions 수동 dispatch는 하지 않는다(`release/homepage`에서 `deploy.yml`을 돌리면 그 브랜치가 공개된다).
- 색 토큰은 첫 묶음 그대로(`--bg`·`--ink`·`--ink-2`·`--ink-3`·`--line`·`--surface`·`--ring-shadow`·`--ring-shadow-hover`·`--img-outline`). 강조색 없음. 글자 대비 4.5:1 이상, 반투명 색은 실제 바탕 위에 합성한 값으로 잰다.
- 등장과 스크롤 등장은 `transform`·`opacity`·`clip-path`만. `transition: all` 금지. 숨김 상태는 `html.js` 아래에서만. 첫 화면 안의 요소에는 스크롤 등장을 걸지 않는다. 올림 효과는 `(hover: hover) and (pointer: fine)`에서만.
- 화면 문구에 아직 하지 않는 일을 하는 것처럼 적지 않는다. 납품 실적처럼 읽히는 문장을 쓰지 않는다. 문안 정본에 없는 문장을 지어 쓰지 않는다(§1-11).
- 확정 전 자료에는 `provisional: true`(§1-7).
- 캡처: JPEG, `sips` 품질 82, 파일마다 340,000B 이하. 카드에 쓰는 `cover`는 1440×900. `shots`의 `width`·`height`는 파일의 실제 픽셀 크기다. 원본 PNG는 저장소에 넣지 않는다.
- 의존성을 더하거나 바꾸지 않는다. 그림을 줄이는 도구도 저장소에 들이지 않는다.
- 단위 시험은 실제 `content/work`가 아니라 `__tests__/fixtures/work`를 읽는다(`WORK_DIR`). e2e는 실제 `content/work`를 읽는다(§0) — e2e의 단언은 작업의 수에 기대지 않는다(Task 6이 둘째 작업을 더해도 깨지지 않게).
- e2e는 로컬 `--project=chromium`. 3000번에 다른 서버가 떠 있으면 `webServer.env`가 먹지 않는다 — 돌리기 전에 `lsof -iTCP:3000 -sTCP:LISTEN`이 비어 있어야 한다.
- 스타일을 바꾸는 작업의 시험은 **변이로 실패를 보인 뒤 복원**한다. 파일을 `cp f "$TMPDIR/x.bak"`로 떠 두고 변이를 걸고, `cp "$TMPDIR/x.bak" f`로 되돌린 뒤 `grep`으로 원래 줄을 확인한다(새 파일은 `git checkout`으로 못 되돌린다).
- 커밋 `<type>(<scope>): <subject>`, 도구 푸터 없음.

## Review Focus

1. **`shots`의 크기와 실제 파일이 다를 때** — `width`·`height`를 잘못 적으면 그림이 일그러지거나 자리가 늦게 잡혀 화면이 밀린다. 쪽의 모든 캡처는 `naturalWidth`·`naturalHeight`가 속성과 같다. → Task 3의 e2e 「every shot has its real size」.
2. **320px 화면의 캡처** — 세로로 긴 휴대폰 캡처와 1440px 캡처가 쪽을 가로로 밀지 않는다. 휴대폰 캡처는 넓은 화면에서도 320px을 넘지 않는다. → Task 3의 폭 시험과 「the phone shot stays phone-sized」.
3. **자바스크립트를 끈 기기** — 목록 카드와 사례의 여섯 구역이 모두 보인다(숨김은 `.js` 아래에서만). → Task 2·3의 no-js 시험.
4. **작업 자료의 빠진 칸과 끊긴 글자** — `why`·`role`·`stack`·`shots`·본문이 비었거나 캡처 칸이 틀리면 빌드가 파일 이름과 칸 이름을 대며 멈춘다. 따옴표 없이 쉼표 든 대체 글을 한 줄 꼴로 쓰면 글자가 끊기는 대신 모르는 키로 멈춘다. 조용히 빈 구역이나 반쪽 대체 글이 나가지 않는다. → Task 1 「rejects」 열둘과 「keeps an alt text with commas whole」.
5. **탭을 켠 뒤 갈 곳이 없는 링크** — 작업 파일 이름을 바꾸거나 지웠는데 다른 쪽의 링크가 남는 일. 빌드의 모든 `<a href="/work…">`가 `out/` 안의 쪽으로 풀린다. → Task 4 Step 4의 링크 해소 검사.

---

### Task 1: 작업 자료 — 칸 넓히기와 온도비치 내용

**Files:**
- Modify: `lib/work.ts`, `__tests__/lib/work.test.ts`, `__tests__/fixtures/work/one.mdx`, `__tests__/fixtures/work/two.mdx`, `content/work/ondobeach.mdx`
- Create: `__tests__/fixtures/work-invalid/<dir>/<dir>.mdx` — `<dir>`는 Step 1 표의 열둘(폴더마다 파일 하나, 그 칸만 틀리고 나머지는 `one.mdx`와 같다), `public/work/ondobeach/region.jpg`, `public/work/ondobeach/beach.jpg`, `public/work/ondobeach/phone.jpg`

**Interfaces:**
- Produces (`lib/work.ts`, 첫 묶음 것에 더함):
  - `interface WorkShot { src: string; alt: string; width: number; height: number }`
  - `interface Work` — 지금 칸에 `why: string; role: string; stack: string[]; shots: WorkShot[]`. `body`는 「무엇」.
  - `function getWorkBySlug(slug: string): Work | null`
  - `function workHost(url: string): string` — 프로토콜과 끝 `/`를 뗀다.
  - `function isTallShot(shot: WorkShot): boolean` — `height > width`.
  - 검증 — 던지는 `Error`의 메시지는 `<파일 이름>: '<칸 이름>' …` 꼴(첫 묶음의 `requireString`과 같다). 규칙 아홉: ① `why` 빈 글자 ② `role` 빈 글자 ③ `stack`이 빈 배열이거나 글자 아닌 것이 있음 ④ `shots`가 빈 배열 ⑤ 캡처의 `src`가 `/work/<slug>/`로 시작하지 않음 ⑥ `alt`가 빈 글자 ⑦ `width`가 양의 정수가 아님 ⑧ `height`가 양의 정수가 아님 ⑨ 본문이 빈 글자(칸 이름 `body`). 더해 ⑩ 캡처 항목에 `src`·`alt`·`width`·`height` 밖의 키가 있으면 그 키 이름으로 던진다 — 따옴표 없는 대체 글이 쉼표에서 끊기면 뒤 조각이 값 `null`인 키로 붙는데(§1-3), 이 규칙이 그것을 빌드에서 멈춘다.
- 사례 쪽(Task 3)이 `getWorkBySlug`·`workHost`·`isTallShot`을, 목록(Task 2)이 `getAllWork`·`workKindLabel`을 쓴다.

**온도비치 자료**(`content/work/ondobeach.mdx`, 문안 정본 §3의 글자 그대로. `provisional: true`는 남긴다 — §1-7):

```mdx
---
title: 온도비치
summary: 직접 만들어 운영 중인 수온 지도 서비스. 해수욕장과 해양 관측소의 수온을 지도 한 장에 모았습니다.
kind: own
order: 1
cover: /work/ondobeach/home.jpg
coverAlt: 온도비치 첫 화면
url: https://ondobeach.com
why: 바다낚시가 취미라, 제가 보려고 만들었습니다.
role: 기획부터 화면, 데이터 수집과 가공, 데이터베이스, 배포와 운영까지 한 사람이 맡아, 방향을 정하고 결과를 검토했습니다. 코드 작성에는 AI 코딩 도구(Claude Code)를 썼습니다.
stack:
  - Next.js
  - TypeScript
  - MapLibre
  - PostgreSQL(PostGIS)
  - Tailwind CSS
shots:
  - src: /work/ondobeach/home.jpg
    width: 1440
    height: 900
    alt: "온도비치 첫 화면 — 한반도 연안의 수온을 색으로 칠한 지도, 왼쪽의 지역 목록, 아래쪽의 날짜별 예보 막대"
  - src: /work/ondobeach/region.jpg
    width: 1440
    height: 900
    alt: "부산광역시 페이지 — 시군구 목록, 지역 설명, 해수욕장마다의 수온"
  - src: /work/ondobeach/beach.jpg
    width: 1440
    height: 900
    alt: "해운대해수욕장 상세 — 지점 설명, 최근 7일 수온 막대그래프, 활동별 해석, 주변 지점의 수온"
  - src: /work/ondobeach/phone.jpg
    width: 640
    height: 1385
    alt: "휴대폰에서 본 온도비치 첫 화면 — 수온 지도와 예보 시간 막대"
provisional: true
---

해수욕장과 해양 관측소의 수온을 지도 한 장에 모아 보여 줍니다. 공공기관의 관측 자료를 자동으로 모아 갱신하고, 며칠 뒤까지의 수온 예보를 시간대별로 넘겨 볼 수 있습니다. 지점마다 수온, 파고, 물때, 바람과 최근 7일 기록을 한 화면에 정리했습니다.
```

`summary`가 바뀌므로 홈 카드와 서비스별 「관련 작업」 카드의 한 줄도 이 글자로 바뀐다(같은 칸을 읽는다). 목록 칸(`stack`·`shots`)은 블록 꼴로 쓰고 쉼표가 든 글자는 따옴표로 감싼다(§1-3).

- [ ] **Step 1: 실패하는 테스트** — fixtures `one.mdx`(own, `url` 있음, 넓은 캡처 하나와 세로 캡처 하나, 본문 한 문단)·`two.mdx`(client, `url` 없음, 캡처 하나)에 새 칸을 채운다. `one.mdx`의 첫 캡처 대체 글은 쉼표가 든 `"첫째 화면 — 목록, 본문, 아래 막대"`(따옴표로 감쌈). 무효 fixtures는 아래 표의 열둘.

```ts
// __tests__/lib/work.test.ts에 더함 — 파일 머리에 afterEach가 없으면 더한다(서비스 시험과 같다)
afterEach(() => {
  vi.unstubAllEnvs()
})
it('reads the new fields', () => {
  const one = getWorkBySlug('one')!
  expect(one.why).not.toBe('')
  expect(one.stack.length).toBeGreaterThan(0)
  expect(one.shots.map(isTallShot)).toEqual([false, true])
  expect(one.body.trim()).not.toBe('')
})
it('keeps an alt text with commas whole', () => {
  expect(getWorkBySlug('one')!.shots[0].alt).toBe('첫째 화면 — 목록, 본문, 아래 막대')
})
it('finds nothing for an unknown slug', () => expect(getWorkBySlug('nope')).toBeNull())
it('shows the host of the address', () => {
  expect(workHost('https://ondobeach.com')).toBe('ondobeach.com')
  expect(workHost('https://ondobeach.com/')).toBe('ondobeach.com')
})
it('accepts the valid fixtures', () => expect(getAllWork().map((w) => w.slug)).toEqual(['one', 'two']))
it.each([
  ['missing-why', 'why'],          // ① why: ''
  ['missing-role', 'role'],        // ② role 없음
  ['empty-stack', 'stack'],        // ③ stack: []
  ['non-string-stack', 'stack'],   // ③ stack: [Next.js, 3]
  ['empty-shots', 'shots'],        // ④ shots: []
  ['bad-src', 'src'],              // ⑤ src: /work/other/a.jpg
  ['empty-alt', 'alt'],            // ⑥ alt: ""
  ['bad-width', 'width'],          // ⑦ width: 1.5
  ['bad-height', 'height'],        // ⑧ height: 0
  ['empty-body', 'body'],          // ⑨ 본문 없음
  ['unquoted-alt', '본문'],        // ⑩ 한 줄 꼴 `- { src: …, width: …, height: …, alt: 첫째 화면 — 목록, 본문 }` (따옴표 없음 → 키 '본문': null)
  ['extra-shot-key', 'caption'],   // ⑩ caption: x
])('rejects %s naming the file and the field', (dir, field) => {
  vi.stubEnv('WORK_DIR', path.join(__dirname, '../fixtures/work-invalid', dir))
  expect(() => getAllWork()).toThrow(new RegExp(`${dir}\\.mdx: .*'${field}'`))
})
```

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/lib/work.test.ts` → `getWorkBySlug`·`workHost`·`isTallShot`이 없어 FAIL.
- [ ] **Step 3: 로더 구현** — `lib/work.ts`에 위 Interfaces. 첫 묶음의 `requireString`을 다시 쓴다.
- [ ] **Step 4: 통과 확인** — 같은 명령 PASS. `npm run test:run` rc 0(fixtures를 읽는 `Card`·`HomeWork`·`ServiceDetail`·`list-roles` 시험 포함).
- [ ] **Step 5: 실제 내용이 빌드를 멈추는 것을 본다** — 아직 `ondobeach.mdx`를 고치기 전에 `npm run build:production` → `ondobeach.mdx: 'why' 값이 없습니다` 같은 메시지로 rc ≠ 0(홈이 `getAllWork()`를 부른다). 빠진 칸이 조용히 넘어가지 않음을 실제 내용으로 본다.
- [ ] **Step 6: 캡처를 줄여 싣는다** — 브리프가 넘긴 원본으로 §1-3의 명령 셋. 그다음 `for f in public/work/ondobeach/*.jpg; do echo "$f $(stat -f%z "$f") $(sips -g pixelWidth -g pixelHeight "$f" | awk '/pixel/{printf "%s ", $2}')"; done` → 넷 다 340,000 이하, 크기는 1440 900 · 1440 900 · 1440 900 · 640 1385.
- [ ] **Step 7: 온도비치 자료를 채운다** — 위 블록. 대체 글은 §1-3(구현 브리프가 확인한 글자).
- [ ] **Step 8: 빌드 확인** — `npm run build:production` rc 0. `grep -c "직접 만들어 운영 중인 수온 지도 서비스" out/index.html` → `1` 이상. `grep -rn "provisional: true" content/work/` → 한 줄.
- [ ] **Step 9: Commit** — `feat(work): 작업 자료에 왜·맡은 범위·기술·캡처 칸을 더하고 온도비치 사례를 채운다`

### Task 2: 작업 목록 `/work/`

**Files:**
- Create: `app/work/page.tsx`(기본 내보내기 `WorkPage`), `__tests__/components/WorkPage.test.tsx`, `__tests__/fixtures/work-single/one.mdx`(`fixtures/work/one.mdx`의 사본), `e2e/work.spec.ts`
- Modify: `content/site.ts`(`WORK_PAGE`), `components/site/Card.tsx`(`eager`), `app/globals.css`(필요하면 목록 격자 위 여백만), `e2e/widths.spec.ts`·`e2e/no-js.spec.ts`·`e2e/band.spec.ts`(경로 `/work/` 더함)

**Interfaces:**
- Consumes: `getAllWork`·`workKindLabel`(Task 1), `PageBand`, `WorkCard`.
- Produces (`content/site.ts`): `WORK_PAGE: { title: '작업'; lead: Copy }` — `lead`는 구현 브리프가 싣는 문장(§1-11), 확인 전이면 `provisional: true`.
- Produces: `WorkCard`에 선택 prop `eager?: boolean` — 참이면 캡처가 `loading="eager"`. 다른 자리의 카드는 지금처럼 `lazy`.
- 페이지: §1-1의 첫 두 줄. 메타데이터 `getPageMetadata({ title: WORK_PAGE.title, description: WORK_PAGE.lead.text, path: '/work/' })`. 작업이 0개면 카드 격자를 그리지 않는다(실제로는 Task 3의 빌드 오류가 먼저 막는다).

- [ ] **Step 1: 실패하는 테스트**

```tsx
// __tests__/components/WorkPage.test.tsx — fixtures: one(own), two(client)
afterEach(() => {
  vi.unstubAllEnvs()
})
it('has the band title and a card per work in order, each a link with its kind', () => {
  render(<WorkPage />)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('작업')
  const cards = screen.getAllByRole('link').filter((a) => href(a).startsWith('/work/'))
  expect(cards.map(href)).toEqual(['/work/one', '/work/two']) // next/link가 끝 /를 뗀다 — 견줄 때 떼고 본다
  expect(cards[0].textContent).toContain('직접 운영')
  expect(cards[1].textContent).toContain('의뢰 작업')
  expect(cards[1].textContent).not.toContain('직접 운영')
})
it('one work is one wide card and no placeholder', () => {
  vi.stubEnv('WORK_DIR', oneOnlyDir) // fixtures/work-single/one.mdx
  const { container } = render(<WorkPage />)
  expect(container.querySelectorAll('.work-card')).toHaveLength(1)
  expect(container.querySelector('.work-card--wide')).not.toBeNull()
})
it('loads the first-screen captures eagerly', () => {
  const { container } = render(<WorkPage />)
  for (const img of container.querySelectorAll('img')) expect(img.getAttribute('loading')).toBe('eager')
})
```

```ts
// e2e/work.spec.ts — 새 주소가 404 화면이 아니라 제 쪽인지. 404 화면(app/not-found.tsx)에도 <h1>이 있어서
// widths·no-js 시험만으로는 쪽이 없어도 통과한다 — 응답 코드와 <h1> 글자를 단정한다. Task 3·6이 줄을 더한다.
const ROUTES: [string, string][] = [['/work/', '작업']]
for (const [path, h1] of ROUTES) {
  test(`${path} answers 200 with its own h1`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res!.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1)
  })
}
```

`e2e/widths.spec.ts`·`e2e/no-js.spec.ts`(「new screens without javascript」)·`e2e/band.spec.ts`의 경로 목록에 `/work/`를 더한다.

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/components/WorkPage.test.tsx` → 모듈 없음 FAIL. `npx playwright test e2e/work.spec.ts --project=chromium` → 응답 404, `<h1>` 「페이지를 찾을 수 없습니다」로 FAIL. (`widths`·`no-js`·`band`의 `/work/`는 이 시점에 404 화면으로도 통과할 수 있다 — 쪽이 있다는 증거는 `work.spec`이 맡는다.)
- [ ] **Step 3: 구현** — 시험의 `href`는 `(a) => a.getAttribute('href')!.replace(/\/$/, '')`, `oneOnlyDir`는 `fixtures/work-single`의 절대 경로.
- [ ] **Step 4: 통과 확인** — `npx vitest run __tests__/components/WorkPage.test.tsx` PASS. `npx playwright test e2e/work.spec.ts e2e/widths.spec.ts e2e/no-js.spec.ts e2e/band.spec.ts --project=chromium -g "/work/"` PASS.
- [ ] **Step 5: 변이로 시험이 공허하지 않음을 본다** — 셋, 하나씩 걸고 되돌린다. (1) `WorkCard`에 넘기는 `label`을 뺀다 → vitest 첫 시험 FAIL. (2) `eager`를 넘기지 않는다 → 셋째 시험 FAIL. (3) `globals.css`의 `.works--single`(786행 근처)의 `grid-template-columns`를 `1440px`로 → `widths.spec`의 `/work/`가 **1024·1440px에서만** FAIL하고 320·390·768px은 통과한다. 뒤에 오는 `@media (max-width: 860px) { .works, .svc-grid { grid-template-columns: 1fr } }`(902행 근처)가 860px 이하에서 이기기 때문이다 — 좁은 폭의 통과는 시험이 공허해서가 아니라 캐스케이드다. 매번 `cp`로 되돌리고 `grep`으로 원래 줄을 확인한다.
- [ ] **Step 6: Commit** — `feat(work): 작업 목록과 낮은 띠 머리`

### Task 3: 사례 페이지 `/work/<slug>/`

**Files:**
- Create: `app/work/[slug]/page.tsx`, `components/work/WorkSections.tsx`, `components/site/Block.tsx`, `components/work/WorkShots.tsx`, `components/work/WorkStack.tsx`, `__tests__/components/WorkDetail.test.tsx`, `__tests__/fixtures/work-empty/.gitkeep`(`.mdx`가 없는 폴더 — 시험의 `emptyDir`)
- Modify: `components/site/PageBand.tsx`(`kicker`), `components/services/ServiceSections.tsx`(`Block`을 옮긴 곳에서 가져옴 — 동작 그대로), `app/globals.css`(띠 `kicker`, 캡처 그림, 기술 목록, 주소 링크), `e2e/work.spec.ts`(Task 2의 것에 더함), `e2e/widths.spec.ts`·`e2e/no-js.spec.ts`·`e2e/band.spec.ts`(경로 `/work/ondobeach/`)

**Interfaces:**
- Consumes: `getAllWork`·`getWorkBySlug`·`workHost`·`isTallShot`·`workKindLabel`(Task 1), `mdxComponents`·`mdxOptions`(지금 것).
- Produces: `PageBand({ title: string; lead: string; kicker?: string })` — `kicker`가 있으면 `<h1>` 앞에 `<p className="page-band__kicker">`. 없으면 지금과 같은 마크업.
- Produces: `Block({ title: string; children: ReactNode })` — `components/services/ServiceSections.tsx`에서 옮긴 것, 마크업과 클래스 그대로.
- Produces: `WorkSections({ work: Work; body: ReactNode })` — 띠 아래 구역 여섯(§1-1의 차례와 이름, 「주소」는 `work.url`이 있을 때만). `body`는 쪽 파일이 서버에서 렌더한 「무엇」(`<article className="prose max-w-none"><MDXRemote …/></article>`).
- Produces: `WorkShots({ shots: WorkShot[] })` — `<figure>`마다 `<img loading="lazy" decoding="async" width height alt>`, 세로 캡처의 `figure`에 `work-shot--tall`. 그림마다 `Reveal kind="rise"`(§1-1).
- Produces: `WorkStack({ items: string[] })` — `<ul role="list" className="work-stack">`.
- Produces (`app/work/[slug]/page.tsx`): 기본 내보내기는 `PageBand`(`kicker`=`workKindLabel(kind)`, `title`, `lead`=`summary`)와 `WorkSections`를 잇기만 한다. `generateStaticParams()` — `getAllWork().map(({ slug }) => ({ slug }))`, `dynamicParams = false`. 작업이 0개면 `Error('content/work에 작업이 하나도 없다')`(서비스와 같은 까닭). `generateMetadata` — `getPageMetadata({ title: work.title, description: work.summary, path: '/work/<slug>/' })`.
- **시험의 꼴: 쪽 파일을 통째로 render하지 않는다.** 쪽 안의 `MDXRemote`(`next-mdx-remote/rsc`)는 async 서버 컴포넌트라 jsdom의 `render`가 그리지 못한다. 서비스별 페이지와 같은 꼴로 — 구역은 `WorkSections`에 `body`를 넘겨 시험하고, 쪽 파일은 `generateStaticParams`·`generateMetadata`만 본다(`ServiceDetail.test.tsx`와 같다). 쪽 전체의 짜임은 e2e(`work.spec`)가 본다.

- [ ] **Step 1: 실패하는 테스트**

```tsx
// __tests__/components/WorkDetail.test.tsx — fixtures
afterEach(() => {
  vi.unstubAllEnvs()
})
const names = ['무엇', '왜', '맡은 범위', '화면', '쓴 기술', '주소']
const one = getWorkBySlug('one')!
const two = getWorkBySlug('two')!
it('draws every section in order', () => {
  render(<WorkSections work={one} body={<p>본문</p>} />)
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(names)
  expect(screen.getByText('본문')).toBeTruthy()
  expect(screen.getByText(one.why)).toBeTruthy()
  expect(screen.getByText(one.role)).toBeTruthy()
})
it('has no address section without a url', () => {
  render(<WorkSections work={two} body={<p>본문</p>} />)
  expect(screen.queryByRole('heading', { name: '주소' })).toBeNull()
})
it('links the address by its host in the same tab', () => {
  render(<WorkSections work={one} body={null} />)
  const a = screen.getByRole('link', { name: 'example.com' })
  expect(a.getAttribute('href')).toBe('https://example.com')
  expect(a.getAttribute('target')).toBeNull()
})
it('lazy-loads shots with their real size and marks tall ones', () => {
  const { container } = render(<WorkShots shots={one.shots} />)
  const imgs = container.querySelectorAll('img')
  expect([...imgs].map((i) => [i.getAttribute('width'), i.getAttribute('height'), i.getAttribute('loading'), i.getAttribute('alt')])).toEqual(one.shots.map((s) => [String(s.width), String(s.height), 'lazy', s.alt]))
  expect(container.querySelectorAll('.work-shot--tall')).toHaveLength(1)
})
it('band puts the kicker right before the title', () => {
  render(<PageBand kicker="직접 운영" title="첫째 작업" lead="l" />)
  expect(screen.getByRole('heading', { level: 1 }).previousElementSibling!.textContent).toBe('직접 운영')
})
it('band without kicker is unchanged', () => {
  const { container } = render(<PageBand title="t" lead="l" />)
  expect(container.querySelector('.page-band__kicker')).toBeNull()
})
it('builds a page per fixture work', async () => expect(await generateStaticParams()).toEqual([{ slug: 'one' }, { slug: 'two' }]))
it('stops the build when there is no work at all', async () => {
  vi.stubEnv('WORK_DIR', emptyDir)
  await expect(generateStaticParams()).rejects.toThrow(/작업이 하나도 없다/)
})
it('takes title and description from the work', async () => {
  const meta = await generateMetadata({ params: Promise.resolve({ slug: 'one' }) })
  expect(meta.title).toBe('첫째 작업')
  expect(meta.description).toBe(one.summary)
})
```

```ts
// e2e/work.spec.ts에 더함 — 실제 content/work. 작업의 수에 기대지 않는다(장 수는 온도비치 사례 하나의 것).
// ROUTES에 ['/work/ondobeach/', '온도비치']를 더한다(Task 2의 200·h1 시험).
test('every shot has its real size', async ({ page }) => {
  await page.goto('/work/ondobeach/')
  const imgs = page.locator('main figure img')
  await expect(imgs).toHaveCount(4) // 온도비치의 shots 넷(§1-3) — 0장이면 아래 반복이 아무것도 안 보고 통과하므로 먼저 센다
  for (const img of await imgs.all()) {
    await img.scrollIntoViewIfNeeded()
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
    const [nw, nh, w, h] = await img.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight, Number(el.getAttribute('width')), Number(el.getAttribute('height'))])
    expect([nw, nh]).toEqual([w, h])
  }
})
for (const width of [320, 1440]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })
    test('the phone shot stays phone-sized', async ({ page }) => {
      await page.goto('/work/ondobeach/')
      const tall = page.locator('.work-shot--tall img')
      await expect(tall).toHaveCount(1)
      const box = await tall.boundingBox()
      expect(box!.width).toBeLessThanOrEqual(Math.min(320, width - 40))
    })
  })
}
// 대비 헬퍼는 누적 불투명도 0인 요소를 건너뛴다 — 드러남 효과(구역 제목, 「화면」의 그림)가 스크롤 전에는 0이라 빠진다.
// 스크립트를 끈 상태에서는 숨김이 걸리지 않으므로(숨김은 .js 아래에서만) 모든 글자가 재어진다.
test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false })
  test('nothing on the work pages is below 4.5:1', async ({ page }) => {
    for (const p of ['/work/', '/work/ondobeach/']) {
      await page.goto(p)
      await expect(page.getByRole('heading', { level: 2, name: '맡은 범위' })).toHaveCount(p === '/work/' ? 0 : 1)
      expect(await lowContrast(page)).toEqual([]) // e2e/helpers/contrast.ts
    }
  })
})
```

`/work/ondobeach/`를 `e2e/widths.spec.ts`·`e2e/no-js.spec.ts`(「new screens without javascript」)·`e2e/band.spec.ts`(멈춤 단추가 `kicker`와 제목을 덮지 않는다)의 경로에 더한다.

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/components/WorkDetail.test.tsx` → 모듈 없음 FAIL. `npx playwright test e2e/work.spec.ts --project=chromium` → `/work/ondobeach/`가 응답 404·`<h1>` 「페이지를 찾을 수 없습니다」, 캡처 0장으로 FAIL(`/work/`의 줄은 Task 2에서 이미 통과).
- [ ] **Step 3: 구현** — `Block`을 옮기고 `ServiceSections`가 가져다 쓰게 한다(서비스 시험이 그대로 통과해야 한다). 값: `kicker`는 `.card-tag`와 같은 14px·`--ink-2`, 아래 12px. 캡처 `figure`는 `margin: 0`, 그림 `display: block; width: 100%; height: auto; border-radius: 16px; outline: 1px solid var(--img-outline); outline-offset: -1px`, 사이 간격 20px. `.work-shot--tall`은 `width: min(320px, 100%)`. 기술 목록은 `display: flex; flex-wrap: wrap; gap: 8px 20px`. 주소 링크는 밑줄(`text-underline-offset: 0.2em`).
- [ ] **Step 4: 통과 확인** — `npx vitest run __tests__/components/WorkDetail.test.tsx` PASS. `npx playwright test e2e/work.spec.ts e2e/widths.spec.ts e2e/no-js.spec.ts e2e/band.spec.ts --project=chromium -g "work"` PASS. `npm run test:run` rc 0(`ServiceDetail` 시험 포함). `npm run build:production` 뒤 `test -f out/work/ondobeach/index.html` rc 0, 대체 글이 쉼표 뒤까지 실렸는지 `grep -c "아래쪽의 날짜별 예보 막대" out/work/ondobeach/index.html` → `1` 이상.
- [ ] **Step 5: 변이로 시험이 공허하지 않음을 본다** — 넷, 하나씩 걸고 되돌린다. (1) `.work-shot--tall`의 `width` 줄을 지운다 → 「the phone shot stays phone-sized」 FAIL. (2) `ondobeach.mdx`의 `phone.jpg` `height`를 `1384`로 → 「every shot has its real size」 FAIL. (3) `.page-band__kicker`의 색을 `rgb(255 255 255 / 0.3)`으로 → 대비 시험 FAIL. (4) `globals.css`의 `.js .reveal` 숨김 규칙에서 `.js `를 뗀다(스크립트 없이도 숨김) → no-js 시험의 `/work/ondobeach/` FAIL(구역 제목이 숨는다). 매번 `cp`로 되돌리고 `grep`으로 원래 줄을 확인한다.
- [ ] **Step 6: Commit** — `feat(work): 사례 페이지 — 무엇·왜·맡은 범위·화면·쓴 기술·주소`

### Task 4: 작업 탭 켜기

**Files:**
- Modify: `lib/site.ts`(`work`의 `ready: true`), `__tests__/lib/site.test.ts`, `__tests__/components/HomeWork.test.tsx`, `__tests__/components/ServiceDetail.test.tsx`, `e2e/no-js.spec.ts`, `e2e/homepage.spec.ts`

**Interfaces:**
- Consumes: Task 2·3의 쪽.
- Produces: `getNavItems()` → 서비스·작업·블로그·문의. `isNavReady('work') === true`. §0의 다섯 자리가 켜진다.

- [ ] **Step 1: 실패하는 테스트로 바꾼다** — 지금 「작업이 아직 아니다」를 단정하는 시험을 「켜졌다」로 뒤집는다.

```ts
// site.test.ts
expect(getNavItems().map((i) => i.label)).toEqual(['서비스', '작업', '블로그', '문의'])
expect(isNavReady('work')).toBe(true)
// HomeWork.test.tsx — 「hides the work list link until the work tab is ready」를 바꿈
render(<HomeWork works={[w]} />)
expect(screen.getByRole('link', { name: '작업 전체 보기' }).getAttribute('href')!.replace(/\/$/, '')).toBe('/work')
expect(screen.getAllByRole('link').map(href)).toContain('/work/one')
// 「adds no 직접 운영 label」은 그대로 둔다
// ServiceDetail.test.tsx — 「related work cards are not links until the work tab is ready」를 바꿈
expect(screen.queryAllByRole('link').filter((a) => href(a).startsWith('/work')).map(href)).toEqual(['/work/one'])
```

`e2e/no-js.spec.ts`의 「every ready tab is reachable on a narrow screen」 이름 목록에 「작업」을 더한다. `e2e/homepage.spec.ts`의 「is branded Joonangler and offers the three ready tabs」는 탭 **개수**를 단정한다(`toHaveCount(3)`) — `4`로 바꾸고 시험 이름도 `four ready tabs`로 고친다.

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/lib/site.test.ts __tests__/components/HomeWork.test.tsx __tests__/components/ServiceDetail.test.tsx` → FAIL. `npx playwright test e2e/no-js.spec.ts e2e/homepage.spec.ts --project=chromium` → 「작업」 없음 FAIL.
- [ ] **Step 3: 구현** — `NAV_ITEMS`의 `work`를 `ready: true`. 다른 파일은 고치지 않는다(다섯 자리가 이 값을 읽는다).
- [ ] **Step 4: 통과와 링크 해소** — 위 두 명령 PASS. `npm run build:production` 뒤:

```bash
grep -rhoE '<a [^>]*href="/work[^"#?]*' out --include=*.html | grep -oE 'href="/work[^"#?]*' | sed 's/^href="//' | sort -u | while read p; do test -f "out${p%/}/index.html" && echo "ok $p" || echo "MISSING $p"; done
```

→ `ok /work/`와 `ok /work/ondobeach/`만 있고 `MISSING`은 없다. `<a>` 태그의 링크만 본다 — 정적 HTML에 그림 미리 받기(`<link rel="preload" … href="/work/ondobeach/home.jpg">`)가 남으면 캡처 주소를 쪽 링크로 잘못 잡기 때문이다. 운영 빌드의 `/`에서 `grep -c 'href="/work/"' out/index.html` → `1` 이상(내비·바닥·「작업 전체 보기」). 링크 해소 검사가 공허하지 않음을 보이려고 `out/work/ondobeach/index.html`을 잠깐 다른 이름으로 옮겨 `MISSING /work/ondobeach/`가 나오는 것을 본 뒤 되돌린다.
- [ ] **Step 5: Commit** — `feat(nav): 작업 탭을 켠다`

### Task 5: 둘째 묶음 검증과 검토용 캡처 (설계 §15)

**Files:**
- Modify: `e2e/motion.spec.ts`(`/work/`의 띠 멈춤 시험 더함)

설계 §15의 항목을 이 묶음에 대어 본 결과:

| §15 항목 | 이 묶음 | 어디서 |
|---|---|---|
| 화면 폭 320·390·768·1024·1440 | 걸린다 — 새 쪽 둘, 넓은 캡처와 세로 캡처 | Task 2·3의 `widths.spec` 경로, Task 3의 변이 |
| 「모션 줄이기」 | 걸린다 — 새 쪽 둘의 띠 배경과 스크롤 등장 | 아래 Step 1 |
| 자바스크립트 끔 | 걸린다 — 카드와 사례 구역 | Task 2·3의 no-js 시험 |
| 움직임 녹화(문장과 점이 모이는 순간, 옮겨 갈 때 튀는 점) | **걸리지 않는다** — 홈 첫 화면의 모양 움직임을 바꾸지 않는다. 새 쪽의 띠는 첫 묶음의 모양 없는(`plain`) 배경 그대로다 | — |
| 글 주소 그대로 | 걸린다(회귀 확인) — 블로그 경로는 바꾸지 않지만 사이트맵에 새 쪽이 들어간다 | 아래 Step 2 |
| Lighthouse 접근성과 성능 | 걸린다 — 캡처가 무거운 쪽 | 아래 Step 4 |
| 다듬기 검토(`make-interfaces-feel-better` full) | 걸린다 | 아래 Step 5 |
| 병합 전 `/gate`, 병합 게이트 | 걸린다 | 아래 Step 7 |

- [ ] **Step 1: 모션 줄이기** — `e2e/motion.spec.ts`의 「reduced motion」에 `/work/`에서 띠 캔버스가 1초 사이에 그대로인 시험을 더하고, 「without reduced motion the canvas moves」에도 `/work/`를 더한다. 둘이 반대로 갈리는 것이 공허하지 않다는 증거다. `npx playwright test e2e/motion.spec.ts --project=chromium` PASS. 스크롤 등장은 모션 줄이기에서 움직임 없이 또렷해지기만 하는지 `/work/ondobeach/`에서 `getComputedStyle(…).transform === 'none'`으로 본다.
- [ ] **Step 2: 글 주소와 새 주소** — `npm run check:routes` → diff 없음, rc 0. 운영 빌드 뒤 `grep -o '<loc>[^<]*/work/[^<]*</loc>' out/sitemap.xml` → `/work/`와 `/work/ondobeach/` 두 줄.
- [ ] **Step 3: e2e 전체** — `npx playwright test --project=chromium` → 전부 PASS. 깨진 것이 있으면 목록을 PR에 적는다.
- [ ] **Step 4: Lighthouse** — 운영 빌드를 `python3 -m http.server 4173 -d out`으로 띄워 `/work/`와 `/work/ondobeach/`, 모바일·데스크톱. 접근성 점수와 지적, LCP·CLS·TBT를 PR에 적는다. 「좋음」(LCP ≤ 2.5s, CLS ≤ 0.1)을 넘으면 까닭을 적는다. `/work/`의 LCP 요소가 카드 캡처인지 `<h1>`인지 적는다(캡처면 Task 2의 `eager`가 맞는 선택인지 본다).
- [ ] **Step 5: 다듬기 검토** — `make-interfaces-feel-better` full 모드로 `/work/`와 `/work/ondobeach/`를 보고 고친 것과 남긴 것을 PR에 적는다.
- [ ] **Step 6: 검토용 캡처** — §1-8의 여섯 장. 운영 빌드(`npm run build:production`, 실제 `content/`)를 `python3 -m http.server 4173 -d out`으로 띄우고(백그라운드, PID를 적어 두고 끝나면 그 PID만 끈다), 저장소 뿌리에서 아래를 돌린다. `SHOTS_DIR`은 구현 브리프가 정하는 저장소 밖 폴더다.

```bash
SHOTS_DIR=<브리프가 정한 폴더> node --input-type=module <<'EOF'
import { chromium } from '@playwright/test'
const out = process.env.SHOTS_DIR
const b = await chromium.launch()
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 }, deviceScaleFactor: w === 390 ? 2 : 1 })
  await p.goto('http://localhost:4173/work/', { waitUntil: 'networkidle' })
  await p.screenshot({ path: `${out}/work-list-${w}.png` })
  await p.goto('http://localhost:4173/work/ondobeach/', { waitUntil: 'networkidle' })
  // 끝까지 내려 스크롤 등장을 다 드러낸다
  for (let y = 0; y < (await p.evaluate(() => document.documentElement.scrollHeight)); y += 400) { await p.mouse.wheel(0, 400); await p.waitForTimeout(120) }
  await p.waitForTimeout(800)
  await p.screenshot({ path: `${out}/work-ondobeach-${w}-full.png`, fullPage: true })
  // 두 구역만 잘라 낸다 — 떠 있는 내비가 글을 덮지 않게 숨긴다
  await p.addStyleTag({ content: '.site-nav { visibility: hidden !important }' })
  const box = async (name) => p.locator('section', { has: p.getByRole('heading', { level: 2, name, exact: true }) })
    .evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY } })
  const [a, c] = [await box('왜'), await box('맡은 범위')]
  await p.screenshot({ path: `${out}/work-ondobeach-${w}-why-role.png`, fullPage: true, clip: { x: 0, y: a.top, width: w, height: c.bottom - a.top } })
  await p.close()
}
await b.close()
EOF
```

`ls "$SHOTS_DIR"` → PNG 여섯. 쪽 전체 캡처와 잘라 낸 캡처에서 「왜」·「맡은 범위」 두 문단이 다 보이고 내비에 가리지 않는지 눈으로 확인한다. 함께 넘길 것은 §1-8.
- [ ] **Step 7: 게이트** — Node 24로 `npm ci && npm run lint && npm run type-check && npm run test:run && npm run build:production` → rc 0. 그다음 `/gate`.
- [ ] **Step 8: 공개 전 목록 갱신** — `grep -rn "provisional: true" content/`의 결과를 PR 본문에 붙인다(`content/work/ondobeach.mdx`가 들어 있어야 한다 — §1-7).
- [ ] **Step 9: Commit** — `test(work): 작업 화면의 모션 줄이기 시험`

### Task 6: 「이 홈페이지」 사례 (브리프 2b, 맨 끝)

§1-6의 시작 조건 셋과 온도비치 두 문장의 사용자 검토 답(§1-7)이 다 있을 때만 연다.

**Files:**
- Create: `content/work/homepage.mdx`(`kind: own`, `order: 2`), `public/work/homepage/{home.jpg,phone.jpg,about.jpg[,post.jpg]}`
- Modify: `content/work/ondobeach.mdx`(`provisional` 떼기, 검토에서 바뀐 문장), `e2e/work.spec.ts`(`ROUTES`), `e2e/widths.spec.ts`·`e2e/no-js.spec.ts`·`e2e/band.spec.ts`(경로 `/work/homepage/`)

**Interfaces:**
- Consumes: Task 1의 칸 그대로. 새 코드 없음.

- [ ] **Step 1: 실패를 본다** — `e2e/work.spec.ts`의 `ROUTES`에 `['/work/homepage/', <브리프가 준 작업 이름>]`을 먼저 더하고 `npx playwright test e2e/work.spec.ts --project=chromium -g "/work/homepage/"` → 응답 404·`<h1>` 「페이지를 찾을 수 없습니다」로 FAIL. (`widths`만으로는 404 화면의 `<h1>`이 보여 통과한다 — 이 작업의 실패 시험은 `work.spec`이다.) 다른 e2e 목록에도 경로를 더한다.
- [ ] **Step 2: 캡처를 뜬다** — §1-6의 화면을 모으는 브랜치의 운영 빌드에서 `prefers-reduced-motion: reduce`로. 줄이는 명령과 상한은 §1-3과 같다(`cover`는 1440×900).
- [ ] **Step 3: 자료를 채운다** — 브리프에 실린 확인된 문안과 대체 글. 문안이 확정이면 `provisional`을 달지 않는다.
- [ ] **Step 4: 통과 확인** — `npx playwright test e2e/work.spec.ts e2e/widths.spec.ts e2e/no-js.spec.ts e2e/band.spec.ts --project=chromium` PASS. 운영 빌드에서 `/`·`/work/`의 작업 카드가 둘이고 둘 다 넓은 카드가 아닌 것(`grep -c 'work-card--wide' out/work/index.html` → `0`), Task 4 Step 4의 링크 해소 검사에 `ok /work/homepage/`가 더해진 것.
- [ ] **Step 5: 게이트와 다듬기** — Task 5의 Step 4·5·7을 `/work/`와 `/work/homepage/`에.
- [ ] **Step 6: 온도비치의 임시 표시를 뗀다(§1-7)** — 브리프에 실린 사용자 검토 답대로 `content/work/ondobeach.mdx`의 `why`·`role`을 고치고(고칠 곳이 없으면 그대로) `provisional: true` 줄을 지운다. `grep -rn "provisional: true" content/work/` → 출력 없음, rc 1. 문장을 고쳤으면 `npx vitest run` rc 0과 `npm run build:production` rc 0을 다시 본다.
- [ ] **Step 7: Commit** — `feat(work): 이 홈페이지 사례를 싣고 온도비치 사례의 임시 표시를 뗀다`

---

## 실기기로 볼 축 (구현 때)

e2e의 계산 스타일과 터치 흉내는 기기의 실제 그리기를 대신하지 못한다. 2a의 완료 전에(2b는 2b의 완료 전에) 실제 휴대폰에서 본다.

1. **좁은 화면의 캡처** — 320~390px에서 넓은 캡처와 휴대폰 캡처가 가로로 넘치지 않는지, 손가락으로 쪽을 옆으로 밀었을 때 쪽 전체가 따라 밀리지 않는지(iOS Safari·Android Chrome). 캡처 속 글자가 읽을 만한지도 본다 — 1440px 캡처를 390px 폭에 그리면 글자가 약 4분의 1로 준다.
2. **카드를 누르는 자리** — `/work/`와 홈의 작업 카드는 카드 전체가 링크다. 누른 자리가 어디든 사례로 가는지, 스크롤하려고 댄 손가락이 링크를 누르지 않는지, 누른 뒤 올림 고리가 남지 않는지.
3. **휴대폰 브라우저의 강제 어두운 화면** — Android Chrome의 웹 콘텐츠 자동 어두운 테마, 삼성 인터넷의 어두운 모드, iOS Safari에서 캡처(밝은 화면을 뜬 그림)의 색이 뒤집히거나 어두워지는지, 카드의 고리 그림자와 캡처 테두리(`--img-outline`)가 사라지거나 밝게 바뀌는지.
4. **이동 통신망에서 사례 페이지** — 캡처 넷(합계 약 870KB)이 스크롤을 따라 늦게 받아지는 동안 자리가 먼저 잡혀 글이 밀리지 않는지.

## 공개 전 확인 목록에 더할 것

- `grep -rn "provisional: true" content/work/`가 빈 것 — 사용자가 「왜」·「맡은 범위」를 화면으로 검토하고 답했다(§1-7).
- `WORK_PAGE.lead`가 확인된 문장이고 `provisional`이 없다.
- 「이 홈페이지」 사례가 실렸는지, 아니면 하나로 공개하기로 정했는지(§1-6).
- `for f in public/work/*/*.jpg; do stat -f%z "$f"; done`가 모두 340,000 이하. 원본 PNG가 저장소에 없다(`git ls-files 'public/work/**/*.png'`가 빈 것).
- `curl -sI https://ondobeach.com`이 2xx 또는 3xx — 사례의 주소가 살아 있다.
- Task 4 Step 4의 링크 해소 검사에 `MISSING`이 없다.
- 실기기 축 3(강제 어두운 화면)의 결과.
