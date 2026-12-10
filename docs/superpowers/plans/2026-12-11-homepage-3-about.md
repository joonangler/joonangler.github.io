# 홈페이지 셋째 묶음 — 소개 페이지 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 설계 §14 순서의 셋째 — `/about/` 소개 페이지를 확정 문안으로 만들고, 채널 목록에 「무엇을 올리는 곳인지」 한 줄을 더하고, 소개 탭을 켠다.

**Architecture:** 새 짜임은 없다. 머리는 낮은 띠 `PageBand`, 구역은 `Block`, 기술 목록은 작업 사례의 `WorkStack`을 그대로 쓴다. 문안은 다른 쪽과 같이 `content/site.ts`의 상수 하나(`ABOUT_PAGE`)에, 채널의 한 줄은 채널 목록(`lib/channels.ts`)에 둔다. 「기록」 문단의 두 판은 빌드 때 공개 글 수(홈의 「기록」과 같은 `getAllPosts()`)로 가른다. 소개로 가는 링크 둘(내비 탭·바닥)은 이미 `NAV_ITEMS`의 `ready` 한 값에 묶여 있어, 그 값을 켜는 작업 하나가 둘을 함께 연다.

**Tech Stack:** Next.js 16 App Router 정적 export · React 19 · TypeScript · Tailwind 4 · vitest(jsdom) · Playwright(로컬, chromium).

**Spec:** `docs/superpowers/specs/2026-11-13-homepage-design.md`(추린 판). 이 묶음의 요건은 §9(소개), 내비는 §4, 바닥은 §11, 색·서체·접근성은 §12, 내용 자료는 §13, 검증은 §15, 맡긴 것은 §16. 첫 묶음 계획 `2026-11-13-homepage-1-skeleton-home-services.md`의 「Global Constraints」를 이어받고, 둘째 묶음 계획 `2026-12-11-homepage-2-work.md`의 시험 규칙(404에서도 통과하는 단정 금지, 0개 반복 금지, 변이로 실패 보이기)을 따른다.

---

## 0. 조사에서 나온 사실 (release/homepage 머리 812b534, 2026-12-11)

「지금 무엇이다」는 그 머리에서 Node 24.24.0으로 돌린 운영 빌드(`npm run build:production`, 실제 `content/`)의 결과와 코드다.

| 볼 것 | 지금 (실측) |
|---|---|
| 소개 탭 | `lib/site.ts`의 `NAV_ITEMS`에서 `about`이 `ready: false`. `out/about/`이 없다. 운영 빌드의 바닥 링크는 「서비스 작업 블로그 문의 GitHub」 |
| 소개로 잇는 자리 | 둘, 모두 `getNavItems()`를 읽는다: 내비 탭(`SiteNav`)과 바닥 링크(`SiteFooter`). `getActiveNavId`는 `NAV_ITEMS`를 돌며 `/about`을 경로 조각 단위로 잡는다(블로그 접두어가 아니므로) |
| 채널 목록 | `lib/channels.ts`의 `getChannels()` — 칸은 `id`·`name`·`href` 셋. 「무엇을 올리는 곳인지」 칸이 **없다**. 주소가 빈 채널은 뺀다. 운영 빌드에는 GitHub 하나만 나온다(바닥에 `threads` 0건 — 스레드 주소 값이 없다). 바닥·문의·서비스의 문의 한 줄이 이 함수를 읽는다 |
| e2e의 채널 | `playwright.config.ts`의 `webServer.env`에 GitHub 주소가 없고 개발 서버는 `.env.production`을 읽지 않는다 — e2e 화면에는 채널이 하나도 없다 |
| 공개 글 | `content/posts`가 없다. 운영 빌드의 `out/posts/`는 자리채움 경로(`__placeholder__`)뿐이다. `content/drafts`(초안 1편)는 `draftsEnabled()`(개발 모드 또는 `INCLUDE_DRAFTS=1`)일 때만 읽힌다 — 운영 빌드에서는 0편이다 |
| 글 수를 세는 곳 | 홈의 「기록」이 `await getAllPosts()`의 길이로 구역을 그릴지 정한다. `getAllPosts`는 `draft: true` 글을 빼고, 초안 폴더는 `draftsEnabled()`일 때만 더한다. 글 폴더는 모듈이 읽힐 때 `POSTS_DIR`에서 정해진다 — 시험은 `vi.stubEnv` 뒤 `vi.resetModules()`로 다시 읽는다(`HomePage.test.tsx`) |
| 시험 fixtures의 글 | `__tests__/fixtures/posts`에 공개 글 여럿과 `draft: true` 글 하나(`2025/draft-post.mdx`). 시험 환경(`NODE_ENV=test`)에서는 초안 폴더를 읽지 않는다 |
| 다시 쓸 것 | `PageBand({ title, lead })` · `Block({ title, children, reveal })`(`reveal={false}`면 제목에 스크롤 등장을 걸지 않는다) · `WorkStack({ items })`(`ul.work-stack`, 낱말 하나씩, 알약 아님) · 본문 문단 `.service-block__body > p`(보조 글자색, 최대 32em) · `.work-text`(`text-wrap: pretty`) |
| 문안의 자리 | 쪽 문안은 `content/site.ts`의 상수(`SERVICES_PAGE`·`WORK_PAGE`·`CONTACT_PAGE`)다. 확정 전 문장은 `Copy = { text, provisional?: true }`로 단다 — 화면과 빌드에 하는 일은 없고 공개 전 `grep -rn "provisional: true" content/`에 잡힌다 |
| 메타 설명 | 작업 목록·문의는 띠의 한 문장을 설명으로 쓴다(`out/work/index.html` 「만든 것과 만든 까닭, 맡은 범위입니다.」). 제목은 `<title>작업 \| Joonangler` 꼴 |
| 사이트맵 | `next-sitemap`이 `out/`의 모든 쪽을 넣고, 블로그 밖 쪽은 기본값(`weekly`·`0.7`)이다. `/about/`도 손대지 않고 들어간다 |
| 주소 점검 | `npm run check:routes`는 블로그 접두어(`/posts`·`/series`·`/tags`·`/search`)만 대조한다 — `/about/`은 사이트맵 grep으로 따로 본다 |
| 404 화면 | `app/not-found.tsx`에 `<h1>`이 있다 — 「`<h1>`이 보인다」만 단정하는 시험은 쪽이 없어도 통과한다 |
| 목록 역할 가드 | `__tests__/components/list-roles.test.tsx`가 `globals.css`에서 `list-style: none` 클래스를 뽑아, 그린 화면에서 그 클래스가 다 보이고 모두 `role="list"`인지 본다. 하한은 8 |
| 시험 결함 | 모바일 메뉴 e2e가 개발 오버레이의 `<nav>`까지 잡아 전체 실행에서 strict 위반으로 실패했다. 이 브랜치의 첫 커밋(a80f618)이 사이트 내비 안으로 좁히고 실제로 펼쳐지는지까지 보게 고쳤다 — 고치기 전 전체 175 통과·1 실패·1 건너뜀, 고친 뒤 176 통과·1 건너뜀 |
| 게이트 | 이 머리에서 첫 빌드는 Next의 에이전트 업그레이드 권유로 rc 1, 다시 돌려 rc 0. 개발 서버도 기동이 번갈아 죽는다 — e2e가 전부 연결 거부면 다시 돈다. 업그레이드 명령은 돌리지 않는다 |

---

## 1. 맡긴 것의 선택

### 1-1. 구역의 차례와 짜임 (설계 §9, 문안 §1)

| 자리 | 고른 것 | 까닭 |
|---|---|---|
| 머리 | `PageBand` — 제목 「소개」, 한 문장 「혼자서, AI와 함께, 어디까지」 | 다른 띠와 같은 꼴(탭 이름 + 문안의 머리 문장) |
| 띠 바로 아래 | 제목 없는 `div.about-intro`에 본문 두 문단(`<p>` 둘). 글자는 본글색, 다른 구역 본문보다 한 단계 크게 | 설계 §9의 「누구인지」다. 문안이 이 문단에 머리 이름을 주지 않아 제목을 두면 새 글자가 된다. `<section>`이 아니라 `div` — 이름 없는 구역 표지를 만들지 않는다 |
| 하는 일 | `Block title="하는 일" reveal={false}` 안에 `ul.about-roles`(`role="list"`) 셋. 항목마다 `<li><strong>만들어 운영합니다.</strong> 생각한 것을 …</li>` | 굵은 첫 문장은 문안에서 문단 안의 앞 문장이다. `<h3>`로 떼면 한 문단이 제목과 본문으로 갈라지고 문단의 글자(`textContent`)가 문안 줄과 달라진다. 서비스 목록의 「일하는 방식」은 머리가 명사구라 `<h3>`이고, 여기는 문장이라 다르게 둔다. 셋이 나란한 것이라 목록으로 읽힌다 |
| AI를 쓰는 방식 | `Block`에 `<p className="work-text">` 한 문단 | 사례의 「왜」·「맡은 범위」와 같은 문단 꼴 |
| 다루는 기술 | `Block`에 `WorkStack items={ABOUT_PAGE.stack}` | §1-5 |
| 채널 | `Block`에 `ul.about-channels`(`role="list"`), 채널 하나가 한 줄. **채널이 0개면 구역째 그리지 않는다** | §1-4. 빈 제목만 남지 않게(문의 쪽이 채널이 없으면 목록을 그리지 않는 것과 같다) |
| 끝의 문의 한 줄 | 두지 않는다 | 설계 §9의 요소에 없다 |

### 1-2. 문안의 문장 → 파일과 칸

| 문안 §1 | 파일 · 칸 |
|---|---|
| 머리 문장 | `content/site.ts` `ABOUT_PAGE.lead` |
| 본문 두 문단 | `ABOUT_PAGE.intro: string[]`(둘) |
| 하는 일 셋 | `ABOUT_PAGE.roles: { make, take, record, recordUpcoming }` — 각 `{ lead: string; body: Copy }`. `take.body`만 `provisional: true`(§1-10) |
| AI를 쓰는 방식 | `ABOUT_PAGE.ai: string` |
| 다루는 기술 | `ABOUT_PAGE.stack: string[]`(여섯, 문안의 차례) |
| 채널 한 줄 | `lib/channels.ts`의 채널마다 `note` |

서비스 목록·작업 목록·문의의 문장이 `content/site.ts`에 있는 방식과 같다. 채널만 채널 목록에 둔다 — 설계 §13이 「채널은 목록 하나, 소개·문의·바닥이 같은 목록을 읽는다」고 정했고, 채널 이름(「GitHub」·「스레드」)이 이미 거기 있다. 유튜브를 더할 때 한 줄에 이름·주소·한 줄이 함께 들어간다.

### 1-3. 「기록합니다」의 두 판

- **빌드 때 자동으로 가른다**: 쪽이 `(await getAllPosts()).length`를 `aboutRoles(count)`에 넘기고, 1 이상이면 `record`, 0이면 `recordUpcoming`을 셋째로 낸다.
- 까닭: 문안은 「첫 글이 나가면 위 문장으로 되돌린다」고 정했다. 값 하나로 두면 첫 글을 올리는 사람이 그 값을 기억해 바꿔야 한다. 홈의 「기록」 구역이 같은 함수로 그릴지를 정하므로 두 화면이 같은 기준으로 갈린다.
- 초안과의 맞물림: `getAllPosts`는 `draft: true`를 빼고 초안 폴더는 운영 빌드에서 읽지 않는다 — 운영 빌드의 지금 값은 0편이라 「기록하려 합니다」 판이다. 개발 서버(초안을 읽는다)와 e2e(fixtures에 공개 글이 있다)에서는 「기록합니다」 판이 나온다. 이 차이는 시험으로 세운다: 빈 폴더 fixture·`draft: true` 글만 있는 fixture → 「기록하려 합니다」, 공개 글이 있는 fixture → 「기록합니다」(Task 1·2).

### 1-4. 채널 줄과 채널 목록에 더할 칸

- `Channel`에 `note: string`(필수)을 더한다. GitHub 「이 홈페이지와 공개한 코드가 있습니다.」, 스레드 「만드는 과정을 짧게 적습니다.」(문안 §1이 계정이 정해지면 더할 줄로 적어 둔 글자). 스레드는 주소 값이 없으면 목록에서 빠지므로 지금 화면에는 GitHub 한 줄만 나온다(§0). 필수 칸이라 나중에 채널을 더하는 사람이 한 줄을 빠뜨리면 타입 검사가 멈춘다.
- 줄: `<li><a href target="_blank" rel="noopener noreferrer">GitHub</a> — 이 홈페이지와 공개한 코드가 있습니다.</li>`. `li`의 글자가 문안 줄 「GitHub — 이 홈페이지와 공개한 코드가 있습니다.」와 같다. 링크는 바닥·문의와 같이 새 탭이다. 채널 이름은 굵게(문안의 굵은 이름), 밑줄로 링크임을 보인다. 누르는 자리는 `.contact-line__channels a`·`.work-link`와 같은 방법(`inline-block` + 위아래 10px)으로 44px, 초점 링도 같은 규칙에 더한다.
- e2e가 채널을 보도록 `playwright.config.ts`의 `webServer.env`에 `NEXT_PUBLIC_GITHUB_URL: 'https://github.com/example'`을 더한다(문의의 메일 자리 주소와 같은 방식). 바닥에도 GitHub가 나오게 되며 운영과 같아진다. `e2e/blog-copy.spec.ts`의 허용 낱말에 「GitHub」가 이미 있다.

### 1-5. 「다루는 기술」

작업 사례의 「쓴 기술」과 같은 `WorkStack`을 쓴다. 같은 종류의 내용(낱말 목록)이고 알약을 쓰지 않는 규칙도 같다. 낱말은 문안 차례 그대로 여섯: Next.js, React, TypeScript, Tailwind CSS, MapLibre, PostgreSQL(PostGIS).

### 1-6. 메타 설명

「Joonangler는 웹과 앱을 만들어 내놓고 운영하는 한 사람의 이름입니다.」(본문 첫 문장). 다른 쪽은 띠의 한 문장을 쓰지만 소개의 머리 문장은 끝이 열린 구절이라 검색 결과에서 쪽이 무엇인지 말하지 못한다. 첫 문장은 쪽이 누구에 관한 것인지 한 문장으로 말한다. 제목은 「소개」(`<title>소개 | Joonangler`).

### 1-7. 소개 탭을 켜는 시점과 내비

- 쪽과 시험이 다 들어간 뒤 마지막 구현 작업(Task 3)에서 `ready: true`로 켠다. 그 사이 `/about/`은 있지만 어디서도 잇지 않는다.
- 바닥의 소개 링크는 같은 값으로 함께 켜진다(새 코드 없음). 바닥 차례는 설계 §11 그대로 서비스 · 작업 · 블로그 · 소개 · 문의 · 채널.
- 탭 다섯이 넓은 화면(861px 이상)에서 한 줄에 서는지, 좁은 화면(320px)에서 펼친 패널이 화면 높이 안에 드는지를 Task 3의 e2e로 잰다. 줄이 바뀌거나 넘치면 내비의 짜임을 바꾸지 않고 폭과 실측을 들고 질문한다.

### 1-8. 첫 화면 안에 드는 구역과 스크롤 등장

- 띠 바로 아래의 소개 문단 둘과 「하는 일」(제목·항목 셋)에는 스크롤 등장을 걸지 않는다. 「하는 일」의 제목은 1440×900에서 띠(360px) + 위 여백(72px) + 소개 문단(약 170px) + 구역 위 여백(168px) ≈ 770px, 390×844에서 ≈ 680px로 첫 화면 안에 든다고 본다(320×568에서는 밖). 첫 화면 안의 숨김은 스크립트가 늦을 때 제목만 숨기고 휴대폰 LCP를 하이드레이션까지 민다(둘째 묶음 리뷰의 지적).
- 「AI를 쓰는 방식」·「다루는 기술」·「채널」의 제목에는 `Block`의 기본 스크롤 등장을 건다. 본문(문단·기술 목록·채널 줄)에는 걸지 않는다 — 사례 쪽과 같다.
- 이 판단은 추정이 아니라 Task 2의 e2e로 선다: (가) 390×844 · 1440×900에서 「하는 일」 제목의 위 끝이 화면 높이 안에 있다(그래서 걸지 않는다), (나) 390×844 · 1440×900 · 320×568에서 처음 열었을 때 `main` 안의 `.reveal`·`.rise-in` 요소가 하나도 화면 높이 안에 있지 않다. 어느 폭에서 「AI를 쓰는 방식」 제목이 첫 화면에 들면 그 제목도 `reveal={false}`로 바꾸고 계획 차이로 PR에 적는다.

### 1-12. 설계에서 벗어난 곳

- **AI를 쓰는 방식**: 설계 §9의 예시 문장(「원인 확인과 테스트와 배포는 직접 합니다」)이 아니라 확정 문안을 싣는다. 에이전트 여럿과 일하는 이야기는 설계가 「문안을 쓸 때 정한다」고 남긴 것이고 확정 문안이 그것을 싣기로 정했다.
- **스크롤 등장**: 설계 §12-4는 「카드와 줄이 10px 올라온다」지만, 「하는 일」 줄은 첫 화면 안이라(§1-8), 채널 줄은 한 줄이라 걸지 않는다. 사례 쪽 본문과 같다.
- **채널**: 설계 §9는 GitHub와 스레드를 적지만 스레드는 주소 값이 없어 나오지 않는다(§1-4).
- **끝의 문의 한 줄 없음**(§1-1)과 **제목 없는 소개 문단**(§1-1)은 설계가 정하지 않은 자리를 고른 것이다.

### 1-9. 설계 §15의 항목

| §15 항목 | 이 묶음 | 어디서 |
|---|---|---|
| 화면 폭 320·390·768·1024·1440 | 걸린다 — 긴 문단, 채널 줄, 탭 다섯 | Task 2의 `widths` 경로, Task 3의 내비 시험 |
| 「모션 줄이기」 | 걸린다 — 띠 배경과 구역 제목의 스크롤 등장 | Task 4 Step 1 |
| 자바스크립트 끔 | 걸린다 — 쪽 전체와 탭 다섯 | Task 2의 no-js 경로, Task 3의 탭 이름 목록 |
| 움직임 녹화(문장과 점이 모이는 순간) | **걸리지 않는다** — 홈 첫 화면의 모양 움직임을 바꾸지 않는다. 띠는 첫 묶음의 모양 없는 배경 그대로다 | — |
| 글 주소 그대로 | 걸린다(회귀 확인) — 사이트맵에 새 쪽이 든다 | Task 4 Step 2 |
| Lighthouse 접근성과 성능 | 걸린다 | Task 4 Step 4 |
| 다듬기 검토(`make-interfaces-feel-better` full) | 걸린다 | Task 4 Step 5 |
| 병합 전 `/gate`, 병합 게이트 | 걸린다 | Task 4 Step 7 |

### 1-10. 임시 표시

「일을 맡습니다」 문단은 서비스 내용이라 다른 작업에서 바뀔 수 있다. `ABOUT_PAGE.roles.take.body`에 `provisional: true`를 단다. 화면에는 보이지 않고 공개 전 `grep -rn "provisional: true" content/`에 잡힌다(첫 묶음의 방식). 이 묶음의 다른 문장은 확정 문안이라 달지 않는다.

### 1-11. 문안에 없는데 화면에 필요한 글자

없다. 띠 제목 「소개」는 탭 이름, 구역 제목 넷은 문안의 굵은 머리 이름, 채널 이름 「GitHub」는 채널 목록의 기존 값이다. 화면에서만 숨긴 제목도 두지 않는다(소개 문단은 띠의 `<h1>` 아래 본문이다).

---

## Global Constraints

- 첫 묶음 계획의 「Global Constraints」를 모두 따른다. 아래는 이 묶음에서 자주 걸리는 것을 옮긴 것이다.
- 게이트는 **Node 24**: `npm ci && npm run lint && npm run type-check && npm run test:run && npm run build:production`.
- 브랜치: `release/homepage`에서 딴 `feat/homepage-3-about` → `release/homepage`로 PR → CI `test` 초록. `main`으로 PR을 열지 않는다. `main`·`release/homepage` 직접 푸시 금지. 병합·배포·Actions 수동 dispatch는 하지 않는다.
- 화면 글자는 문안 정본의 글자 그대로다. 새 문장을 짓지 않는다(§1-11). 실명·사진·메일 주소를 싣지 않는다. 스레드·유튜브·인스타 줄은 주소 값이 없으면 나오지 않는다.
- 색 토큰은 첫 묶음 그대로(`--bg`·`--ink`·`--ink-2`·`--ink-3`·`--line`·`--surface`). 강조색 없음. 글자 대비 4.5:1 이상.
- 등장과 스크롤 등장은 `transform`·`opacity`·`clip-path`만. 숨김은 `html.js` 아래에서만. 첫 화면 안의 요소에는 스크롤 등장을 걸지 않는다(§1-8). 올림은 `(hover: hover) and (pointer: fine)`에서만. 누르는 것은 좁은 화면에서 44px 이상, 키보드 초점이 보인다.
- `list-style: none`을 쓰는 새 클래스는 `role="list"`를 단다(목록 역할 가드).
- 의존성을 더하거나 바꾸지 않는다. Next의 업그레이드 권유를 따르지 않는다.
- 단위 시험은 실제 글이 아니라 fixtures를 읽는다(`POSTS_DIR`). 실제 내용을 더하거나 빼도 시험이 깨지지 않는다.
- e2e는 로컬 `--project=chromium`. 돌리기 전 `lsof -iTCP:3000 -sTCP:LISTEN`이 비어 있어야 한다(`webServer.env`가 먹게).
- 시험은 **실패를 먼저 보고**, 통과 뒤 **변이로 실패를 보인 뒤 복원**한다. 새 파일의 변이는 `cp`로 떠 두고 되돌린 뒤 `grep`으로 원래 줄을 확인한다. 변이가 걸렸는지 `grep -c`로 먼저 본다(BSD sed 주의 — python 치환 권장).
- 커밋 `<type>(<scope>): <subject>`, 도구 푸터 없음.

## Review Focus

1. **공개 글이 0편이거나 초안만 있는 날의 빌드** — 「기록합니다」가 나가면 아직 하지 않는 일을 하는 것처럼 적게 된다. → Task 1 「aboutRoles」와 Task 2의 빈 폴더·초안만 fixture 시험.
2. **채널 주소 값이 없는 빌드** — 「채널」 제목만 덩그러니 남지 않는다. → Task 2 「has no channel section without channels」.
3. **자바스크립트를 끈 기기** — 띠 아래 모든 글자가 보인다. → Task 2의 no-js 경로와 대비 시험.
4. **320px 화면의 긴 문단과 채널 줄** — 가로로 넘치지 않는다. → Task 2의 `widths` 경로.
5. **탭 다섯의 내비** — 861px에서 한 줄, 320×568에서 펼친 패널이 화면 안. → Task 3 「five tabs fit」.

---

### Task 1: 소개 문안 자료와 채널의 한 줄

**Files:**
- Modify: `content/site.ts`(`ABOUT_PAGE`), `lib/channels.ts`(`note`), `__tests__/lib/channels.test.ts`
- Create: `lib/about.ts`, `__tests__/lib/about.test.ts`

**Interfaces:**
- Produces:
  - `content/site.ts`: `export interface AboutRole { lead: string; body: Copy }` · `export const ABOUT_PAGE: { title: '소개'; lead: string; intro: string[]; roles: Record<'make' | 'take' | 'record' | 'recordUpcoming', AboutRole>; ai: string; stack: string[] }` — 타입을 상수 선언에 직접 적는다(`WORK_PAGE`처럼). 적지 않으면 `title`이 `string`으로 넓어지고 `roles`가 줄마다 다른 타입이 되어 시험의 `r.body.provisional`이 TS2339로 `type-check`에서 멈춘다(시험 파일도 `tsconfig`에 든다).
  - `lib/channels.ts`: `Channel`에 `note: string`.
  - `lib/about.ts`: `export function aboutRoles(publishedPosts: number): AboutRole[]` — `[make, take, publishedPosts > 0 ? record : recordUpcoming]`.

**자료**(문안 정본 §1의 글자 그대로. `lead`는 굵은 문장, `body`는 그 뒤):

```ts
export const ABOUT_PAGE: { /* 위 Interfaces의 타입 */ } = {
  title: '소개',
  lead: '혼자서, AI와 함께, 어디까지',
  intro: [
    'Joonangler는 웹과 앱을 만들어 내놓고 운영하는 한 사람의 이름입니다.',
    '혼자 일하지만 혼자 만들지는 않습니다. AI와 함께 만들면 한 사람이 어디까지 갈 수 있는지, 직접 만들어 보며 답을 찾고 있습니다.',
  ],
  roles: {
    make: { lead: '만들어 운영합니다.', body: { text: '생각한 것을 서비스로 만들어 내놓고, 내놓은 뒤에도 직접 운영합니다. 지금 운영 중인 것은 수온 지도 서비스 온도비치입니다.' } },
    // 서비스 내용이라 다른 작업에서 바뀔 수 있다
    take: { lead: '일을 맡습니다.', body: { text: '홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.', provisional: true } },
    record: { lead: '기록합니다.', body: { text: '만들고 운영하며 겪은 것을 글로 남깁니다. 잘된 것과 안 된 것을 함께 적습니다.' } },
    recordUpcoming: { lead: '기록하려 합니다.', body: { text: '만들고 운영하며 겪은 것을 글로 남기려 합니다. 잘된 것과 안 된 것을 함께 적겠습니다.' } },
  },
  ai: '코드 작성에는 AI 코딩 도구(Claude Code)를 씁니다. 일을 나눠 맡는 AI 에이전트 여럿과 한 팀처럼 일하고, 무엇을 맡길지 정하고, 결과를 검토하고, 내보낼지 판단하는 것은 제가 합니다.',
  stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'MapLibre', 'PostgreSQL(PostGIS)'],
}
```

(「수정 · 오류 해결 · 유지보수」의 점은 가운뎃점 U+00B7, 앞뒤 빈칸 하나씩.) 채널의 `note`는 §1-4의 두 글자.

- [ ] **Step 1: 실패하는 테스트**

```ts
// __tests__/lib/about.test.ts
import { aboutRoles } from '@/lib/about'
import { ABOUT_PAGE } from '@/content/site'
const leads = (n: number) => aboutRoles(n).map((r) => r.lead)
it('writes 기록하려 합니다 while nothing is published', () => {
  expect(leads(0)).toEqual(['만들어 운영합니다.', '일을 맡습니다.', '기록하려 합니다.'])
})
it('keeps the upcoming record paragraph as written', () => {
  const r = aboutRoles(0)[2]
  expect(`${r.lead} ${r.body.text}`).toBe('기록하려 합니다. 만들고 운영하며 겪은 것을 글로 남기려 합니다. 잘된 것과 안 된 것을 함께 적겠습니다.')
})
it('writes 기록합니다 once a post is out', () => {
  expect(leads(1)).toEqual(['만들어 운영합니다.', '일을 맡습니다.', '기록합니다.'])
  expect(leads(12)[2]).toBe('기록합니다.')
})
it('marks only the service sentence provisional', () => {
  const all = Object.entries(ABOUT_PAGE.roles).filter(([, r]) => r.body.provisional).map(([k]) => k)
  expect(all).toEqual(['take'])
})

// __tests__/lib/channels.test.ts에 더함
it('says what each channel is for', () => {
  vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
  vi.stubEnv('NEXT_PUBLIC_THREADS_URL', 'https://example.com/threads')
  expect(getChannels().map((c) => [c.name, c.note])).toEqual([
    ['GitHub', '이 홈페이지와 공개한 코드가 있습니다.'],
    ['스레드', '만드는 과정을 짧게 적습니다.'],
  ])
})
```

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/lib/about.test.ts __tests__/lib/channels.test.ts` → `lib/about` 없음·`note` undefined로 FAIL.
- [ ] **Step 3: 구현** — 위 Interfaces와 자료. `aboutRoles`는 `ABOUT_PAGE.roles`만 읽는 순수 함수다(글을 직접 세지 않는다 — 세는 일은 쪽이 한다, Task 2).
- [ ] **Step 4: 통과 확인** — 같은 명령 PASS, `npm run test:run` rc 0, `npm run type-check` rc 0.
- [ ] **Step 5: 변이** — `aboutRoles`의 비교를 `>= 0`으로 바꿔 「writes 기록하려 합니다」 FAIL을 본 뒤 복원. GitHub `note`의 글자 한 자를 바꿔 「says what each channel is for」 FAIL을 본 뒤 복원.
- [ ] **Step 6: Commit** — `feat(about): 소개 문안 자료와 채널마다의 한 줄`

### Task 2: 소개 쪽 `/about/`

**Files:**
- Create: `app/about/page.tsx`(기본 내보내기 `AboutPage`, `generateMetadata`), `components/about/AboutSections.tsx`, `__tests__/components/AboutPage.test.tsx`, `__tests__/fixtures/posts-draft-only/draft-only.mdx`(`draft: true` 한 편, 나머지 frontmatter는 fixtures 글과 같다), `e2e/about.spec.ts`
- Modify: `app/globals.css`(`.about-intro`·`.about-roles`·`.about-channels`, 초점·누르는 자리 목록), `__tests__/components/list-roles.test.tsx`(소개 화면 더함, 하한 8→10), `playwright.config.ts`(`webServer.env`에 GitHub 자리 주소), `e2e/widths.spec.ts`·`e2e/no-js.spec.ts`(「new screens without javascript」)·`e2e/band.spec.ts`(경로 `/about/`), `components/site/PageBand.tsx`(머리 주석의 「뒤 묶음의 소개」만 고침)

**Interfaces:**
- Consumes: `ABOUT_PAGE`·`aboutRoles`·`Channel.note`(Task 1), `getAllPosts`, `getChannels`, `PageBand`, `Block`, `WorkStack`, `getPageMetadata`.
- Produces: `AboutSections({ roles, channels }: { roles: AboutRole[]; channels: Channel[] })` — 소개 문단 둘과 구역 넷(§1-1). `AboutPage`(async)는 `aboutRoles((await getAllPosts()).length)`와 `getChannels()`를 넘긴다. `generateMetadata(): Metadata`는 **동기**다(`app/work/page.tsx`의 꼴 — 시험이 `.description`을 바로 읽는다): `getPageMetadata({ title: '소개', description: ABOUT_PAGE.intro[0], path: '/about/' })`.

- [ ] **Step 1: 실패하는 단위 시험**

```tsx
// __tests__/components/AboutPage.test.tsx — HomePage.test.tsx의 빈 폴더·stubEnv·resetModules 꼴을 따른다
const gh = { id: 'github', name: 'GitHub', href: 'https://github.com/example', note: '이 홈페이지와 공개한 코드가 있습니다.' } as const
it('draws the intro and the four sections in order', () => {
  render(<AboutSections roles={aboutRoles(1)} channels={[gh]} />)
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['하는 일', 'AI를 쓰는 방식', '다루는 기술', '채널'])
  expect(screen.getByText(ABOUT_PAGE.intro[0])).toBeTruthy()
  expect(screen.getByText(ABOUT_PAGE.intro[1])).toBeTruthy()
})
it('keeps each role one sentence run: bold lead, then the body', () => {
  const { container } = render(<AboutSections roles={aboutRoles(1)} channels={[gh]} />)
  const items = [...container.querySelectorAll('.about-roles > li')]
  expect(items.map((li) => li.textContent)).toEqual([
    '만들어 운영합니다. 생각한 것을 서비스로 만들어 내놓고, 내놓은 뒤에도 직접 운영합니다. 지금 운영 중인 것은 수온 지도 서비스 온도비치입니다.',
    '일을 맡습니다. 홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.',
    '기록합니다. 만들고 운영하며 겪은 것을 글로 남깁니다. 잘된 것과 안 된 것을 함께 적습니다.',
  ])
  expect(items.map((li) => li.querySelector('strong')?.textContent)).toEqual(['만들어 운영합니다.', '일을 맡습니다.', '기록합니다.'])
})
it('lists the stack and the channel line as written', () => {
  const { container } = render(<AboutSections roles={aboutRoles(1)} channels={[gh]} />)
  expect([...container.querySelectorAll('.work-stack li')].map((li) => li.textContent).join(', ')).toBe('Next.js, React, TypeScript, Tailwind CSS, MapLibre, PostgreSQL(PostGIS)')
  expect([...container.querySelectorAll('.about-channels > li')].map((li) => li.textContent)).toEqual(['GitHub — 이 홈페이지와 공개한 코드가 있습니다.'])
  const a = screen.getByRole('link', { name: 'GitHub' })
  expect([a.getAttribute('href'), a.getAttribute('target')]).toEqual(['https://github.com/example', '_blank'])
})
it('has no channel section without channels', () => {
  render(<AboutSections roles={aboutRoles(1)} channels={[]} />)
  expect(screen.queryByRole('heading', { name: '채널' })).toBeNull()
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3) // 다른 구역은 남는다 — 0개로 통과하지 않게
})
it('does not scroll-reveal the first-screen section, and does the rest', () => {
  render(<AboutSections roles={aboutRoles(1)} channels={[gh]} />)
  const t = screen.getAllByRole('heading', { level: 2 })
  expect(t.map((h) => h.classList.contains('reveal'))).toEqual([false, true, true, true])
})
// 쪽: 글 수로 판이 갈린다 — 빈 폴더 / draft만 / fixtures(공개 글 있음)
it.each([
  ['an empty posts folder', () => emptyDir('no-posts-'), '기록하려 합니다.'],
  ['a folder with only a draft', () => path.join(__dirname, '../fixtures/posts-draft-only'), '기록하려 합니다.'],
])('writes the upcoming record line for %s', async (_, dir, lead) => {
  vi.stubEnv('POSTS_DIR', dir())
  vi.resetModules()
  const { default: Page } = await import('@/app/about/page')
  render(await Page())
  expect(screen.getByText(lead)).toBeTruthy()
  expect(screen.queryByText('기록합니다.')).toBeNull()
})
it('writes 기록합니다 with published posts', async () => {
  render(await AboutPage()) // 기본 POSTS_DIR = fixtures/posts
  expect(screen.getByText('기록합니다.')).toBeTruthy()
  expect(screen.queryByText('기록하려 합니다.')).toBeNull()
})
it('describes the page with the first intro sentence', () => {
  expect(generateMetadata().description).toBe('Joonangler는 웹과 앱을 만들어 내놓고 운영하는 한 사람의 이름입니다.')
})
```

`list-roles.test.tsx`: `views`에 `render(<AboutSections roles={aboutRoles(1)} channels={getChannels()} />)`를 더하고(그 시험은 GitHub 주소를 이미 stub한다) 하한을 11로 올린다(지금 `list-style: none` 클래스 아홉 + 새 클래스 둘).

- [ ] **Step 2: 실패하는 e2e**

```ts
// e2e/about.spec.ts
test('/about/ answers 200 with its own h1 and lead', async ({ page }) => {
  const res = await page.goto('/about/')
  expect(res!.status()).toBe(200) // 404 화면에도 <h1>이 있다 — 응답 코드와 글자를 함께 본다
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('소개')
  await expect(page.locator('.page-band p')).toHaveText('혼자서, AI와 함께, 어디까지')
})
for (const [w, h] of [[320, 568], [390, 844], [1440, 900]]) {
  test.describe(`${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h } })
    if (w !== 320) {
      // §1-8의 추정: 이 폭에서는 「하는 일」 제목이 첫 화면 안이다 — 그래서 스크롤 등장을 걸지 않는다
      test('the 하는 일 heading starts inside the first screen', async ({ page }) => {
        await page.goto('/about/')
        const box = (await page.getByRole('heading', { level: 2, name: '하는 일' }).boundingBox())!
        expect(box.y).toBeLessThan(h)
      })
    }
    test('nothing in the first screen waits for scroll reveal', async ({ page }) => {
      await page.goto('/about/')
      await expect(page.locator('main .reveal')).toHaveCount(3) // 0개면 아래가 공허하다
      const inFirst = await page.evaluate(() => [...document.querySelectorAll('main .reveal, main .rise-in')]
        .filter((el) => el.getBoundingClientRect().top < innerHeight).map((el) => el.textContent))
      expect(inFirst).toEqual([])
    })
  })
}
test('the channel link is a 44px touch target with the site focus ring', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/about/')
  const link = page.locator('.about-channels a')
  await expect(link).toHaveCount(1) // webServer.env의 GitHub 자리 주소
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await link.focus()
  expect(await link.evaluate((el) => [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineWidth])).toEqual(['solid', '2px'])
})
test.describe('without javascript', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' })
  test('nothing on the about page is below 4.5:1', async ({ page }) => {
    await page.goto('/about/')
    await expect(page.getByRole('heading', { level: 2, name: '채널' })).toHaveCount(1) // 쪽이 그려졌다
    expect(await lowContrast(page)).toEqual([])
  })
})
```

`widths`·`no-js`(「new screens without javascript」)·`band`의 경로 목록에 `'/about/'`을 더한다.

- [ ] **Step 3: 실패 확인** — `npx vitest run __tests__/components/AboutPage.test.tsx __tests__/components/list-roles.test.tsx` → 모듈 없음 FAIL. `npx playwright test e2e/about.spec.ts --project=chromium` → 404로 FAIL(응답 코드 단정).
- [ ] **Step 4: 구현** — `AboutSections`(§1-1의 짜임, 「하는 일」만 `reveal={false}`, 채널 0개면 그 `Block`을 그리지 않음), `app/about/page.tsx`(띠 + `AboutSections`, 메타데이터 §1-6), 픽스처, CSS:
  - `.about-intro p` — 본글색 `var(--ink)`, `font-size: clamp(19px, 2vw, 22px)`, 줄 높이는 본문과 같게, `max-width: 30em`, `text-wrap: pretty`, 문단 사이 여백. 띠 아래 위 여백은 서비스 카드 줄(`.services-cards`)과 같은 `clamp(40px, 6vw, 72px)`.
  - `.about-roles` — `list-style: none; margin: 0; padding: 0`, 항목은 보조 글자색 문단(최대 32em), 항목 사이 위 선(`.plain-list`처럼 `var(--line)`), `strong`은 본글색·600.
  - `.about-channels` — `list-style: none; margin: 0; padding: 0`, 줄은 보조 글자색, 링크는 본글색·600·밑줄(`text-decoration-color: var(--line)`, `.contact-line__channels a`와 같다), 올림은 `(hover: hover) and (pointer: fine)`에서만 색.
  - 다듬기 구역의 초점 목록과 누르는 자리 목록(`.home-more, .contact-line__channels a, .work-link`)에 `.about-channels a`를 더한다.
- [ ] **Step 5: 통과 확인** — Step 3의 두 명령 PASS. `npx playwright test e2e/about.spec.ts e2e/widths.spec.ts e2e/no-js.spec.ts e2e/band.spec.ts --project=chromium` PASS. `npm run test:run` rc 0.
- [ ] **Step 6: 변이** — 각각 실패를 본 뒤 복원하고 `grep`으로 원래 줄 확인:
  1. 「하는 일」의 `reveal={false}`를 뺀다 → 단위 「does not scroll-reveal…」 FAIL, e2e 「nothing in the first screen…」은 세 폭 모두 `.reveal` 개수 4로 FAIL(위치 필터까지 가지 않는다).
  1b. 위치 필터가 공허하지 않음을 따로 보인다: 「하는 일」의 `li` 셋을 `Reveal kind="rise"`로 감싼다(`.reveal` 개수는 3 그대로) → 390×844·1440×900에서 「nothing in the first screen…」이 그 줄 글자를 들고 FAIL, 320×568은 통과.
  2. 쪽에서 `aboutRoles(...)`에 넘기는 값을 `1`로 고정 → 빈 폴더·초안만 시험 FAIL.
  3. `.about-channels a`를 누르는 자리 목록에서 뺀다 → 44px 시험 FAIL.
  4. `AboutSections`에서 채널 0개 조건을 뺀다 → 「has no channel section…」 FAIL.
  5. `.about-channels a`를 초점 목록에서 뺀다 → 초점 시험이 `auto`(브라우저 기본 링)로 FAIL.
- [ ] **Step 7: Commit** — `feat(about): 소개 페이지 — 소개 문단·하는 일·AI를 쓰는 방식·다루는 기술·채널`

### Task 3: 소개 탭 켜기

**Files:**
- Modify: `lib/site.ts`(`about`의 `ready: true`, `getNavItems`가 목록을 인자로 받게), `__tests__/lib/site.test.ts`, `e2e/homepage.spec.ts`, `e2e/no-js.spec.ts`, `e2e/js-guard.spec.ts`
- Create: `e2e/nav.spec.ts`

**Interfaces:**
- Consumes: Task 2의 쪽.
- Produces: `getNavItems(items: readonly NavItem[] = NAV_ITEMS): NavItem[]` → 기본값으로 서비스·작업·블로그·소개·문의. `isNavReady('about') === true`. 내비와 바닥에 소개 링크. 탭이 다 켜지면 `ready` 거름을 지켜 줄 실제 값이 없어지므로, 목록을 인자로 받아 시험이 꺼진 탭을 넣어 볼 수 있게 한다(부르는 곳은 그대로 인자 없이).

- [ ] **Step 1: 실패하는 테스트로 바꾼다**

```ts
// site.test.ts
expect(getNavItems().map((i) => i.label)).toEqual(['서비스', '작업', '블로그', '소개', '문의'])
expect(isNavReady('about')).toBe(true)
// 「knows which tabs are not ready yet」 → 「leaves out a tab that is not ready」로 바꿈
const off = { id: 'about', label: '소개', href: '/about/', ready: false } as const
expect(getNavItems([NAV_ITEMS[0], off]).map((i) => i.id)).toEqual(['services'])
// it.each 표에 더함 — getActiveNavId는 ready를 보지 않아 구현 전에도 통과한다(실패 확인 대상 아님)
['/about/', 'about'],
// e2e/homepage.spec.ts — 「four ready tabs」 → 「five ready tabs」, toHaveCount(4) → toHaveCount(5)
// e2e/no-js.spec.ts · js-guard.spec.ts의 탭 이름 목록에 '소개'(블로그와 문의 사이)
// e2e/nav.spec.ts
for (const w of [861, 1024, 1440]) {
  test(`${w}px: the five tabs stand on one row inside the screen`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 800 })
    await page.goto('/')
    const tabs = page.locator('#site-nav-tabs a')
    await expect(tabs).toHaveCount(5)
    const boxes = await tabs.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [r.top, r.right]))
    expect(new Set(boxes.map(([t]) => Math.round(t))).size).toBe(1)
    expect(Math.max(...boxes.map(([, r]) => r))).toBeLessThanOrEqual(w - 16)
  })
}
test('320×568: the open menu fits in the screen and leads to /about/', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.getByRole('navigation', { name: '사이트' }).getByRole('button', { name: '메뉴' }).click()
  const panel = page.locator('#site-nav-tabs')
  await expect(panel.getByRole('link')).toHaveCount(5)
  expect((await panel.boundingBox())!.y + (await panel.boundingBox())!.height).toBeLessThanOrEqual(568)
  await panel.getByRole('link', { name: '소개', exact: true }).click()
  await expect(page).toHaveURL(/\/about\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('소개')
})
test('the footer links to /about/', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('footer').getByRole('link', { name: '소개', exact: true })).toHaveAttribute('href', /^\/about\/?$/)
})
```

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/lib/site.test.ts` FAIL. `npx playwright test e2e/nav.spec.ts e2e/homepage.spec.ts e2e/no-js.spec.ts e2e/js-guard.spec.ts --project=chromium` → 탭 넷·「소개」 없음 FAIL.
- [ ] **Step 3: 구현** — `NAV_ITEMS`의 `about`을 `ready: true`, `getNavItems`에 기본값 있는 인자. 다른 파일은 고치지 않는다. 변이: `getNavItems`의 `filter`를 지워 「leaves out a tab that is not ready」 FAIL을 본 뒤 복원.
- [ ] **Step 4: 통과와 링크 해소** — 위 명령 PASS. 넓은 폭 시험이 줄 바뀜이나 넘침으로 실패하면 내비 CSS를 고치지 않고 폭과 측정값을 들고 질문한다. `npm run build:production` 뒤:

```bash
grep -rhoE '<a [^>]*href="/about[^"#?]*' out --include=*.html | grep -oE 'href="/about[^"#?]*' | sed 's/^href="//' | sort -u | while read p; do test -f "out${p%/}/index.html" && echo "ok $p" || echo "MISSING $p"; done
grep -c 'href="/about/"' out/index.html
```

→ `ok /about/`만, `MISSING` 없음. `out/index.html`에서 `1` 이상(내비·바닥). 검사가 공허하지 않음을 보이려고 `out/about/index.html`을 잠깐 다른 이름으로 옮겨 `MISSING /about/`을 본 뒤 되돌린다.
- [ ] **Step 5: Commit** — `feat(nav): 소개 탭을 켠다`

### Task 4: 셋째 묶음 검증과 검토용 캡처 (설계 §15)

**Files:**
- Modify: `e2e/motion.spec.ts`(`/about/`의 띠 멈춤 시험)

- [ ] **Step 1: 모션 줄이기** — `e2e/motion.spec.ts`의 「reduced motion」과 「without reduced motion the canvas moves」에 `/about/`을 더한다(두 시험이 반대로 갈리는 것이 공허하지 않다는 증거). 스크롤 등장은 `.reveal`이 `clip-path`만 쓰므로(`transform`은 늘 `none`이라 그것으로는 공허하다) 사례 쪽 시험과 같이 본다: 모션 줄이기에서 `/about/`을 끝까지 스크롤한 뒤 `.reveal` 셋(`toHaveCount(3)` 먼저)의 `clipPath`가 `none` 또는 `inset(0px)`, `transitionDuration`이 `0s`. 짝으로 모션 줄이기를 끈 상태에서 처음 열었을 때 「채널」 제목의 `clipPath`가 닫힌 모양(`inset(0px 0px 100%)`)인지 본다 — 두 시험이 갈리는 것이 공허하지 않다는 증거다. `npx playwright test e2e/motion.spec.ts --project=chromium` PASS.
- [ ] **Step 2: 글 주소와 새 주소** — `npm run check:routes` → 차이 없음, rc 0(차이가 나면 기준본을 다시 만들지 않고 질문). 운영 빌드 뒤 `grep -o '<loc>[^<]*/about/</loc>' out/sitemap.xml` → 한 줄.
- [ ] **Step 3: 문안 대조** — 운영 빌드(실제 `content/`)의 `out/about/index.html`에서 `<script>…</script>`를 먼저 지우고(RSC 자료에 같은 글자가 한 번 더 있다) 태그를 걷고 빈칸을 하나로 접은 글자로 만들어, 문안 정본 §1의 인용 줄(구현 브리프가 준 한 줄 하나씩의 파일 `COPY_LINES`)이 하나씩 들어 있는지 센다. 기록 두 판 가운데 빌드의 공개 글 수에 맞는 판만 들어 있고 다른 판은 0건이어야 한다. 기술 목록은 `li`를 `, `로 이은 글자로 견준다. 명령과 결과를 PR에 적는다.
- [ ] **Step 4: e2e 전체와 Lighthouse** — `npx playwright test --project=chromium` → 실패 없음(깨진 것이 있으면 목록과 까닭을 PR에). 운영 빌드를 `python3 -m http.server 4173 -d out`으로 띄워 `/about/` 모바일·데스크톱 Lighthouse: 접근성 점수와 지적, LCP·CLS. 「좋음」(LCP ≤ 2.5s, CLS ≤ 0.1)을 넘으면 까닭을 적는다. 대비가 가장 낮은 글자 셋을 JS 끔·모션 줄이기에서 잰다.
- [ ] **Step 5: 다듬기 검토** — `make-interfaces-feel-better` full 모드로 `/about/`을 보고 고친 것과 남긴 것을 PR에 적는다.
- [ ] **Step 6: 검토용 캡처** — 운영 빌드를 4173번에 띄우고(PID를 적어 두고 끝나면 그 PID만 끈다) 저장소 밖 폴더(`SHOTS_DIR`, 구현 브리프가 정한다)에: `/about/` 전체(끝까지 스크롤해 등장을 다 드러낸 뒤 `fullPage`) 390×844(2배)·1440×900 한 장씩, 탭 다섯 내비 320×568(메뉴를 펼친 상태)·1440×900 한 장씩. 저장소에 커밋하지 않는다.
- [ ] **Step 7: 게이트** — Node 24로 `npm ci && npm run lint && npm run type-check && npm run test:run && npm run build:production` → rc 0. 그다음 `/gate`.
- [ ] **Step 8: 공개 전 목록** — `grep -rn "provisional: true" content/`의 결과를 PR 본문에 붙인다(`content/site.ts`의 `take` 줄이 들어 있어야 한다).
- [ ] **Step 9: Commit** — `test(about): 소개 화면의 모션 줄이기 시험`

---

## 실기기로 볼 축 (구현 때)

e2e의 계산 스타일과 에뮬은 기기의 실제 그리기를 대신하지 못한다.

1. **좁은 화면의 탭 다섯** — 320~390px에서 「메뉴」를 눌러 펼친 탭 다섯이 화면 안에 들고, 손가락으로 누르기 쉬운지. 펼친 채 쪽을 스크롤할 때 패널이 어떻게 남는지.
2. **긴 문단의 줄바꿈** — 소개 문단 둘과 「AI를 쓰는 방식」이 한국어 낱말 중간에서 끊기지 않는지, 끝줄에 한 낱말만 남지 않는지(`text-wrap: pretty`를 지원하지 않는 Safari 판에서).
3. **채널 링크를 누르는 자리** — 「GitHub」 링크를 손가락으로 누를 때 위아래 줄이 함께 눌리지 않는지, 새 탭으로 열리는지.
4. **강제 어두운 화면** — Android Chrome의 웹 콘텐츠 자동 어두운 테마, 삼성 인터넷, iOS Safari에서 굵은 첫 문장과 보조 글자의 차이가 남는지, 선(`--line`)이 사라지지 않는지.

## 공개 전 확인 목록에 더할 것

- `content/site.ts`의 `ABOUT_PAGE.roles.take`에 `provisional`이 없다 — 서비스 내용이 확정되어 「일을 맡습니다」 문장이 맞는지 확인했다.
- 공개하는 날 운영 빌드의 `/about/`에 나온 「기록」 판이 그날의 공개 글 수와 맞다(자동이지만 눈으로 한 번).
- 스레드 계정이 정해졌으면 주소 값을 넣어 소개·문의·바닥에 한 줄이 함께 나오는지.
