# 홈페이지 — 서비스 「준비 중」 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 서비스 내용이 확정되기 전에 홈페이지를 공개할 수 있게, 임시 서비스 내용을 공개 빌드에서 내리고 서비스 자리를 「준비 중」 모양으로 바꾼다. 서비스의 틀(목록, 서비스별 페이지, 자료를 읽는 함수, 시험)은 지우지 않는다.

**Architecture:** 「준비 중」인지는 따로 두는 값이 아니라 **서비스 자료의 건수**(`getAllServices().length === 0`)로 가른다 — 홈의 「기록」 구역과 소개의 「기록」 문단이 공개 글 수로 가르는 것과 같다. 임시 서비스 파일을 지우면 건수가 0이 되고, 실제 서비스 파일을 더하면 모든 자리가 저절로 「있는」 모양으로 돌아간다. 서비스별 경로는 정적 export가 경로 하나를 요구하므로 블로그와 같은 자리채움 경로(`__placeholder__`, 404 화면·noindex·사이트맵 제외)를 둔다.

**Tech Stack:** Next.js 16 App Router 정적 export · React 19 · TypeScript · vitest(jsdom) · Playwright(로컬, chromium) · next-sitemap.

**Spec:** `docs/superpowers/specs/2026-11-13-homepage-design.md`(추린 판). 걸리는 절은 §2(실패로 보는 것), §4(내비), §5-4(홈의 「맡는 일」), §6(서비스), §10(문의), §13(내용 자료), §14(공개), §15(검증). 첫 묶음 계획 `2026-11-13-homepage-1-skeleton-home-services.md`의 「Global Constraints」를 이어받고, 둘째·셋째 묶음 계획의 시험 규칙(404에서도 통과하는 단정 금지, 0개 반복 금지, 변이로 실패 보이기)을 따른다.

---

## 0. 조사에서 나온 사실 (release/homepage 머리 a1e3f6b, 2026-12-11)

「지금 무엇이다」는 그 머리에서 Node 24.24.0으로 돌린 운영 빌드(`npm run build:production`, 실제 `content/`)의 결과와 코드다. 0건 실험은 임시로 고친 코드로 돌리고 되돌렸다(커밋 없음).

### 0-1. 서비스가 나오는 자리 — 14곳

| # | 자리 | 지금 (실측) |
|---|---|---|
| 1 | 내비의 「서비스」 탭 | 모든 HTML에 `href="/services/"`. `lib/site.ts` `NAV_ITEMS`의 `services`가 `ready: true` |
| 2 | 바닥의 「서비스」 링크 | 같은 `getNavItems()`를 읽는다. 위와 합쳐 쪽마다 `href="/services/"` 2건(404·검색·글 목록·작업·소개·문의 모두) |
| 3 | 홈 「맡는 일」 구역 | `out/index.html`에 `/services/` 3건(내비·바닥·「서비스 전체 보기」)과 `/services/web-app-fix/` 1건(카드 「<가장 작은 가격>원부터」). `HomeServices`는 서비스가 0건이면 `null` |
| 4 | `/services/` 띠의 한 문장 | 「맡는 일과 가격, 일하는 방식입니다.」 — 같은 문장이 `<meta name="description">`·`og:description` |
| 5 | `/services/` 서비스 카드 | 카드 1장(`/services/web-app-fix/`). 0건이면 카드 구역을 그리지 않는다(코드) |
| 6 | `/services/` 「일하는 방식」 넷 | `content/site.ts` `SERVICES_PAGE.principles`. 임시 서비스의 진행 순서에서 온 글자(결제 전 진단, 복사본에서 작업…), 본문마다 `provisional` |
| 7 | `/services/` 「하지 않는 일」 둘 | `SERVICES_PAGE.notDone` — 「소스를 받을 수 없는 서비스의 수정」, 「허락 없는 접근」. 표시 없음 |
| 8 | `/services/` 문의 한 줄 | `SERVICES_PAGE.contactLine` 「하려는 일이 있으면 문의로 알려 주세요」(`provisional`) + 「문의하기」 + 채널 |
| 9 | `/services/web-app-fix/` | 임시 서비스 쪽 전체(첫 화면, 가격 셋, 진행 순서 넷, 준비해 주실 것, 관련 작업 카드 → `/work/ondobeach/`, 문의 한 줄). `<title>막힌 웹·앱 수리와 배포 \| Joonangler`, 설명은 `summary` |
| 10 | 소개 「일을 맡습니다」 | `ABOUT_PAGE.roles.take` 「홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.」(`provisional`). 서비스가 있다는 전제의 문장 |
| 11 | 문의 화면 | 「보낼 때 적으면 좋은 것」 다섯(증상 화면·오류 메시지·소스·쓴 도구·배포할 곳)은 임시 서비스의 준비물과 같은 낱말이다. 상담 안내 한 줄. 둘 다 설계 §10에 적힌 문장이고 표시 없음 |
| 12 | 사이트맵 | `<loc>…/services/</loc>`, `<loc>…/services/web-app-fix/</loc>` 2줄. `robots.txt`는 전부 허용 |
| 13 | 메타·공유 카드 | 4와 9의 값. JSON-LD는 쪽마다 `WebSite` 하나뿐이고 서비스 스키마는 없다 |
| 14 | RSC 자료 | 3·4·5·6·9의 글자가 HTML 옆의 `index.txt`·`__next.*.txt`에 한 번 더 실린다(아래 0-2) |

찾아봤지만 **없는** 자리: 작업 사례에서 서비스로 가는 링크(`out/work/ondobeach/index.html`의 `/services/`는 내비·바닥 2건뿐 — 이어지는 쪽은 서비스별 페이지의 「관련 작업」 카드가 작업으로 가는 한 방향), 404·검색 화면의 안내(내비·바닥뿐), RSS·Atom·JSON 피드(서비스 주소 0), 글 주소 기준본(`scripts/route-snapshot.mjs`는 `/posts|series|tags|search`만 본다), 정적 스크립트 묶음 `out/_next/`(가격·서비스 글자 0).

### 0-2. 임시 서비스의 글자가 운영 빌드에 남는 곳

임시 서비스의 값은 이 계획에 숫자로 옮기지 않고 **자료 파일에서 읽어** 찾는다(검사 A). 금액은 어느 서비스든 같은 꼴이라 꼴로도 찾는다(검사 B). 둘 다 Task 4의 검증으로 그대로 쓴다.

```bash
# 검사 A — 임시 서비스 파일(이 계획의 기준 커밋 a1e3f6b)에서 가격·이름·설명·진행 문장을 읽어 out에서 찾는다
git show a1e3f6b:content/services/web-app-fix.mdx > "$TMP/temp-svc.mdx"
node -e "const m=require('gray-matter')(require('fs').readFileSync(process.argv[1],'utf8')).data;
console.log([...m.prices.map(p=>p.won.toLocaleString('ko-KR')+'원'), m.title, m.summary, m.sub, m.pricesLead, m.contactLine, ...m.steps.map(s=>s.body)].join('\n'))" \
  "$TMP/temp-svc.mdx" > "$TMP/temp-pat.txt"                  # 12줄
grep -rlF -f "$TMP/temp-pat.txt" out | sort
# 검사 B — 금액 꼴(세 자리 쉼표 숫자 + 「원」)
grep -rlE '[0-9]{1,3}(,[0-9]{3})+원' out | sort
```

| 빌드 | 검사 A | 검사 B |
|---|---|---|
| 지금(임시 서비스 있음) | **12개 파일** — `out/{index.html,index.txt,__next._full.txt,__next.__PAGE__.txt}`(홈 카드), `out/services/`의 같은 꼴 넷(목록 카드·일하는 방식), `out/services/web-app-fix/{index.html,index.txt,__next._full.txt,__next.services.$d$slug.__PAGE__.txt}`(쪽 전체) | 12개 파일, 금액 셋이 15·5·5건 — 가장 작은 금액은 카드 셋(홈·목록 각 HTML과 RSC 자료)과 가격 줄에, 나머지 둘은 서비스별 쪽의 넷에만 |
| 0건 실험(0-3, `SERVICES_PAGE`는 그대로) | 4개 파일 — `out/services/`의 넷. 「일하는 방식」 본문 둘이 임시 서비스의 진행 문장과 같은 글자다 | 0 |

- 검사 A가 0건 실험에서도 「일하는 방식」을 잡는다 — 그 글자를 비우는 것(§1-1의 6)까지 이 검사가 지킨다.
- 「원부터」 같은 낱말로는 찾을 수 없다: HTML에서 `…원<!-- -->부터`로 갈린다(0건).
- 정적 스크립트 묶음 `out/_next/`에는 두 검사 모두 0건이다.
- 공개된 `main`의 화면에는 서비스가 없다(`main`에 `content/services`·`app/services`가 없다).
- 저장소 문서: `main`과 `release/homepage`의 첫 묶음 계획과 추린 설계에 임시 서비스의 가격이 적혀 있다(설계 기록으로 「임시」라고 적힌 값). 사이트 빌드에는 들어가지 않는다. 이 계획은 앞선 문서를 고치지 않는다.

### 0-3. 서비스가 0건이면 지금 코드는

| 실험 (`SERVICES_DIR=<빈 폴더> npm run build:production`) | 결과 |
|---|---|
| 지금 코드 그대로 | **rc 1** — `Error: content/services에 서비스가 하나도 없다`(`app/services/[slug]/page.tsx`의 `generateStaticParams`가 던진다) |
| 그 throw만 뺌(임시) | **rc 1** — `Page "/services/[slug]" returned an empty array from "generateStaticParams()". With "output: export", at least one route must be generated.` 빈 배열은 정적 export가 받지 않는다 |
| 블로그처럼 `[{ slug: '__placeholder__' }]`(임시) | **rc 0**. `out/services/__placeholder__/index.html`은 `<title>페이지를 찾을 수 없습니다`·`<meta name="robots" content="noindex"/>`. **사이트맵에 `<loc>…/services/__placeholder__/</loc>`가 들어간다**(블로그 자리채움은 제외 목록에 있고 서비스는 없다). 홈에 「맡는 일」 0건, `/services/` 링크는 내비·바닥 2건. `/services/`는 카드 없이 「일하는 방식」·「하지 않는 일」·문의 한 줄의 `h2` 셋이 남는다. 가격 글자 0 |

되돌린 뒤 `git status`에 추적 파일 변경 없음, 원래 throw 줄 1건 확인.

### 0-4. 임시 표시와 공개 전 확인

- `provisional: true`는 화면과 빌드에 하는 일이 없다. `lib/services.ts`가 값을 읽어 두기만 하고 아무도 쓰지 않는다. 공개 전 확인(첫 묶음 Global Constraints)이 `grep -rn "provisional: true" content/`가 빈 것을 본다.
- 지금 그 grep은 10줄: `content/site.ts` 25(서비스 목록 머리)·29·33·37·43(일하는 방식 넷)·48(서비스 문의 한 줄)·54(작업 목록 머리)·105(소개 「일을 맡습니다」), `content/work/ondobeach.mdx:34`, `content/services/web-app-fix.mdx:38`.
- 그러니 **화면에 나가지 않는 글자라도 표시가 남아 있으면 공개가 막힌다.** 이 계획은 표시를 「화면에 숨기는」 것이 아니라 「글자를 지우거나 확정해 떼는」 쪽으로 맞춘다(§1-6).

### 0-5. 서비스를 전제로 한 시험

- 단위(vitest, `SERVICES_DIR` → `__tests__/fixtures/services`의 alpha·beta): **9개 파일 36건** — `ServiceDetail` 14 · `ServicesPage` 8(띠 공통 1 포함) · `lib/services` 6 · `services-validation` 2 · `HomeWork`의 `HomeServices` 2 · `HomePage` 1 · `Card` 1 · `about` 1(「서비스 문장만 임시」) · `list-roles` 1. fixtures를 읽으므로 실제 파일을 지워도 깨지지 않는다. 바뀌어야 하는 것은 「서비스가 0건이면 빌드를 멈춘다」(`ServiceDetail`), 「일하는 방식 넷」·「하지 않는 일 둘」(`ServicesPage` — 실제 `SERVICES_PAGE`를 읽는다), 「서비스 문장만 임시」(`about`)다.
- e2e(chromium 204건): 서비스 주소·카드에 기대는 것 **22건** — `widths` 10 · `band` 4 · `js-guard` 2 · `no-js` 2 · `print` 2 · `hover` 2. 그중 임시 서비스에 바로 기대는 것 10건(`/services/web-app-fix/` 경로 8, 홈 카드 이름 「막힌 웹·앱」 2). e2e 개발 서버는 `SERVICES_DIR`가 없어 **실제 `content/services`를 읽는다** — 파일을 지우면 그 경로는 404가 되고, 404에도 `<h1>`이 있어 `widths`·`no-js`·`print`·`js-guard`는 **공허하게 통과한다**.
- 탭 이름을 세는 시험(`nav`·`homepage`·`no-js`·`js-guard`의 탭 목록, `SiteNav`, `site`)은 탭을 그대로 두므로 걸리지 않는다. `__tests__/lib/site.test.ts`의 `'/services/web-app-fix/'`는 경로 문자열 시험이라 자료와 무관하다.

---

## 1. 고른 것

### 1-1. 자리마다의 처리 (0-1의 14곳)

| # | 자리 | 처리 | 까닭 |
|---|---|---|---|
| 1 | 내비 탭 | 그대로 둔다 | 설계 §2 목표 둘째(탭 다섯). 「준비 중으로 둔다」는 없애라는 말이 아니다. 탭은 「준비 중」 안내가 있는 목록 주소로 간다 |
| 2 | 바닥 링크 | 그대로 둔다 | 탭과 같은 목록을 읽는다 |
| 3 | 홈 「맡는 일」 | **그리지 않는다** | 설계 §5-4 「서비스는 확정된 것만 카드가 된다」, 「자리만 잡은 것을 내지 않는다」. 글이 없을 때의 「기록」 구역과 같은 꼴. 홈은 간결하게(§2 목표 셋째). 지금 코드가 이미 0건이면 그리지 않는다 — 고칠 것 없음, 시험만 더한다 |
| 4 | 목록 띠의 한 문장 | **「준비 중」 안내를 보인다** | 탭을 누른 사람이 보는 첫 문장이 서비스가 준비 중임을 말해야 한다. 띠의 한 문장은 메타 설명으로도 쓰인다(다른 쪽과 같은 규칙) — 검색 결과에도 같은 말이 나간다. 새 문장(§1-8 ①) |
| 5 | 목록 카드 | 그리지 않는다 | 0건이면 지금 코드가 그리지 않는다 |
| 6 | 일하는 방식 넷 | **공개 빌드에서 뺀다 — 글자를 비운다** | 임시 서비스의 진행 방식이라 실제 서비스에서 다시 쓴다. 숨기기만 하면 `provisional` 줄이 남아 공개 확인이 막힌다(0-4) |
| 7 | 하지 않는 일 둘 | **공개 빌드에서 뺀다 — 글자를 비운다** | 같은 까닭(임시 서비스의 범위 문장) |
| 8 | 목록의 문의 한 줄 | 그대로 둔다 | 「준비 중」인 동안 사람이 할 수 있는 일은 문의다. 문장은 표시가 달린 자리 문안이라 확정이 필요하다(§1-8 ②) |
| 9 | 서비스별 페이지 | **공개 빌드에서 뺀다 — 파일을 지운다** | §1-2. 자리채움 경로 하나만 남는다(404 화면, noindex, 사이트맵 제외) |
| 10 | 소개 「일을 맡습니다」 | **「준비 중」 판을 보인다** — 서비스 수로 가른다 | 지금 문장은 서비스가 있다는 전제로 고른 문장이다. 「기록합니다」/「기록하려 합니다」와 같은 두 판 방식(§1-3). 새 문장(§1-8 ③) |
| 11 | 문의 화면 | 그대로 둔다 | 설계 §10이 정한 문장이고 표시가 없다. 상담을 먼저 한다는 안내는 「준비 중」과 어긋나지 않는다. 닫을 까닭이 코드나 설계에 없다 |
| 12 | 사이트맵 | `/services/`는 둔다, 서비스별은 자료를 따라 빠진다, 자리채움은 **제외 목록에 더한다** | §1-4 |
| 13 | 메타·공유 카드 | 4와 같은 문장으로 바뀐다. 서비스별은 쪽과 함께 빠진다 | 띠의 한 문장 = 설명 규칙 |
| 14 | RSC 자료 | 3·5·6·7·9와 함께 빠진다 | 같은 렌더 결과에서 나온다. 검증은 `out` 전체를 찾는다(Task 4) |

**허브의 기본안과 다른 곳**: 하나. 기본안은 「서비스별 페이지는 공개 빌드에 만들지 않는다」인데, 정적 export가 동적 경로에 경로 하나를 요구해서(0-3) `/services/__placeholder__/` 하나가 남는다. 서비스 쪽이 아니라 404 화면이고, noindex에 사이트맵 제외라 블로그가 글 0편일 때와 같다. 기본안이 정하지 않은 홈(3)과 소개(10)는 위와 같이 골랐다.

### 1-2. 임시 서비스 자료를 빼는 방법 — 파일을 지운다

`content/services/web-app-fix.mdx`를 지운다. 비교:

| 방법 | 공개 뒤 실제 내용으로 갈 때 | 그 밖 |
|---|---|---|
| **파일을 지운다(고름)** | 실제 서비스 파일을 더하면 끝. 임시 파일은 실제 서비스(목록이 둘로 바뀐다)와 이름·가격·진행이 달라 되살릴 일이 없다 | 로더·시험을 고치지 않는다. 파일은 git 이력에 남는다. 폴더가 비면 git이 폴더를 지우지만 로더는 폴더가 없으면 빈 목록이다(`fs.existsSync`) |
| 자료에 「공개하지 않음」 칸 | 칸을 지우거나 임시 파일을 지우는 일이 따로 남는다 | 로더 검증·시험이 는다. 파일의 `provisional` 줄이 남아 공개 확인이 막힌다 |
| 폴더를 가름(`content/services-pending/`) | 파일을 옮기거나 지운다 | 초안 폴더 같은 장치(환경값, 개발 모드 분기)가 하나 더 생긴다. `content/` 아래라 공개 확인 grep에 걸린다 |

### 1-3. 0건을 어디서 가르나 — 자료의 건수

`getAllServices().length`로 가른다. 쓰는 곳은 셋이다: 서비스 목록(띠 문장·구역), 서비스별 `generateStaticParams`(자리채움), 소개 `aboutRoles`(「일을 맡습니다」 두 판). 홈은 `HomeServices`가 이미 건수로 가른다.

- 「기록」과 같은 방식이다: 홈 `HomeLog`와 소개 `aboutRoles`가 `getAllPosts()`의 길이로 가르고, 공개하는 날의 자료가 화면을 정한다.
- 값 하나(`SERVICES_PENDING`)를 두면 「값은 준비 중인데 파일은 있음」, 「값은 끝났는데 파일은 없음」 두 어긋남이 생기고, 공개 뒤 실제 내용으로 갈 때 값과 파일을 함께 바꿔야 한다. 설계 §2 목표 넷째(파일 하나를 더하면 늘어난다)와도 건수 쪽이 맞는다.

### 1-4. 사이트맵과 검색 색인

- `/services/`: **사이트맵에 두고 색인을 막지 않는다.** 탭이 가는 실제 쪽이고, 설명이 「준비 중」 문장이라 검색 결과도 같은 말을 한다. 서비스가 들어오면 빌드마다 `lastmod`가 바뀌어 다시 읽힌다.
- `/services/<이름>/`: 자료를 따라 생긴다. 0건이면 없다.
- `/services/__placeholder__/`: `next-sitemap.config.mjs`의 `exclude`에 `'/services/__placeholder__*'`를 더한다(블로그 셋과 같은 줄). 쪽은 `notFound()`로 404 화면과 `noindex`가 된다(0-3에서 실측).
- 고르지 않은 안 — 「준비 중」 동안 `/services/`를 noindex·사이트맵 제외: `getPageMetadata`에 robots를 넘기고 `next-sitemap.config.mjs`가 서비스 폴더를 세야 한다. 두 곳이 건수를 따로 읽게 되고, 얻는 것은 검색 결과에 「준비 중」 문장이 잠시 덜 보이는 것뿐이다.

### 1-5. 서비스 목록 쪽의 짜임

- 0건: `PageBand(title='서비스', lead=SERVICES_PAGE.pendingLead)` → `ContactLine(SERVICES_PAGE.contactLine.text)`. 그 밖의 구역은 없다. 메타 설명도 `pendingLead`.
- 1건 이상: 지금 짜임 그대로(띠 `intro` → 카드 → 일하는 방식 → 하지 않는 일 → 문의 한 줄). 다만 「일하는 방식」·「하지 않는 일」은 목록이 비면 구역을 그리지 않는다 — 6·7의 글자를 비웠으므로, 실제 서비스가 먼저 들어오고 원칙 문장이 늦게 와도 빈 제목이 나가지 않게. 서비스별 페이지의 「목록이 빈 구역은 그리지 않는다」와 같은 규칙.
- 1건 이상의 짜임을 `components/services/ServicesList.tsx`로 떼어 서비스와 문안을 인자로 받는다(소개의 `AboutSections`와 같은 꼴). 실제 `SERVICES_PAGE`의 원칙이 빈 동안에도 시험이 fixture 문안으로 원칙 넷·하지 않는 일 둘의 그리기를 지킨다.

### 1-6. 임시 표시를 어디까지 떼나

| 줄 | 이 묶음에서 | 까닭 |
|---|---|---|
| `content/services/web-app-fix.mdx:38` | 파일과 함께 없어진다 | §1-2 |
| `content/site.ts` 29·33·37·43 (일하는 방식 넷) | 글자와 함께 없어진다(`principles: []`) | §1-1의 6 |
| `content/site.ts` 25 (`intro`, 서비스가 있을 때의 목록 머리) | **뗀다**(구현 브리프가 이 문장이 정해진 문안임을 확인해 넘긴다 — 첫 묶음 계획에는 「자리 문안」으로 들어왔다) | 0건 동안에는 나가지 않는다. 실제 서비스가 들어올 때 다시 맞는지 본다(아래 「되돌릴 때」) |
| `content/site.ts` 105 (`take`, 서비스가 있을 때의 「일을 맡습니다」) | **뗀다** | 같은 까닭. 0건 동안에는 `takeUpcoming`이 나간다 |
| `content/site.ts` 48 (`contactLine`) | 구현 브리프가 확정 여부를 넘긴다 — 확정이면 떼고, 새 문장이면 바꿔 단다(표시 없이) | 0건 동안에도 화면에 나간다(§1-8 ②) |
| `content/site.ts` 54 (작업 목록 머리), `content/work/ondobeach.mdx:34` | 그대로 | 서비스가 아니다. 이 묶음의 범위 밖 |

이 묶음 뒤 `grep -rn "provisional: true" content/`는 **2줄**(작업 둘)이어야 한다. 새로 넣는 두 문장(`pendingLead`, `takeUpcoming`)은 확정된 문장으로 받으므로 표시를 달지 않는다. 공개 전 확인 목록의 방식(grep이 빈 것)은 바꾸지 않는다 — 표시를 「숨기는」 대신 「떼는」 쪽으로 맞췄기 때문이다.

### 1-7. 설계에서 벗어나는 곳

- **공개 순서**: 설계 §2 「실패로 보는 것 — 서비스 내용이 확정되기 전에 공개된다」와 §14 「공개는 서비스가 구체화되어 확정된 뒤」. 이 계획은 서비스 내용이 확정되기 전에 공개하고 서비스를 「준비 중」으로 두는 순서를 따른다. 임시 내용이 공개 빌드에 남지 않는 것(Task 4)으로 「확정 전 내용이 공개된다」는 실패는 피한다. 설계 문서의 두 문장을 고칠지는 계획 밖에서 정한다.
- **§6 서비스 목록의 짜임 1~5**: 0건 동안 1(띠)과 5(문의 한 줄)만 그린다. 띠의 한 문장은 §6의 「한 문장」 자리에 「준비 중」 문장이 들어간다.
- **§6 서비스별 페이지**: 0건 동안 없다. 자리채움 경로 하나(404)가 남는다(§1-1).
- **§5-4 홈의 구역 셋**: 0건 동안 둘(작업·기록 — 글이 0편이면 작업 하나).
- **첫 묶음 계획 Task 13 「서비스가 0개면 빌드 오류 — 서비스가 없는 사이트는 공개하지 않는다」**: 자리채움 경로로 바꾼다.
- **§9 소개 「하는 일」**: 「일을 맡습니다」가 서비스 수로 두 판이 된다.

### 1-8. 새 문장이 필요한 자리 — 셋 (이 계획은 짓지 않는다)

| | 자리 | 조건 | 지금 그 자리의 문장 |
|---|---|---|---|
| ① | `/services/` 띠의 한 문장 `SERVICES_PAGE.pendingLead` (0건일 때) | 띠 제목 「서비스」(h1) 바로 아래 한 문장. **메타 설명과 공유 카드 설명으로도 쓰인다** — 검색 결과에서 홀로 읽혀야 한다. 다른 띠 문장 길이(14~24자) 안팎, 한 문장. 서비스 이름·가격·까닭을 적지 않는다. 바로 아래에 ②의 문의 한 줄이 온다 | 「맡는 일과 가격, 일하는 방식입니다.」(서비스가 있을 때의 판으로 남는다) |
| ② | `/services/` 문의 한 줄 `SERVICES_PAGE.contactLine` (0건·1건 이상 모두) | `h2` 한 줄, 옆에 「문의하기」 단추와 채널 링크. ①의 바로 아래. 지금 문장을 그대로 확정해도 된다 | 「하려는 일이 있으면 문의로 알려 주세요」(자리 문안 표시) |
| ③ | 소개 「하는 일」의 둘째 항목 `ABOUT_PAGE.roles.takeUpcoming` (0건일 때) | 굵은 첫 구절(`lead`, 마침표로 끝남) + 이어지는 문장(`body`), 한 문단. 앞은 「만들어 운영합니다.」, 뒤는 「기록합니다.」/「기록하려 합니다.」 — 같은 꼴의 두 판 짝(「기록하려 합니다」)을 참고. 메타 설명에는 쓰이지 않는다. `body`는 지금 `take`와 달라야 한다(같으면 두 판이 필요 없다 — §1-9의 고르지 않은 안 ③) | 「**일을 맡습니다.** 홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.」 |

홈은 새 문장이 없다(구역을 그리지 않는다). 문의 화면도 없다.

### 1-9. 고르지 않은 안으로 바꾸면

1. **탭을 숨긴다**(`NAV_ITEMS`의 `services`를 `ready: false`): Task 2는 그대로 필요하다(주소는 여전히 빌드된다 — 숨긴 탭의 쪽이 「준비 중」을 말해야 한다). 더할 것: `e2e/nav.spec.ts`·`homepage.spec.ts`·`no-js.spec.ts`·`js-guard.spec.ts`의 탭 다섯 → 넷, `site.test.ts`의 탭 목록, 바닥 링크 시험. 넓은 화면의 내비 폭 시험 값이 바뀐다. 설계 §2 목표 둘째와 어긋난다. 되돌릴 때 값 하나.
2. **홈에 「맡는 일」을 「준비 중」으로 그린다**: `HomeServices`에 0건 판(제목 + 새 문장 + 「서비스 전체 보기」 또는 문의 링크)이 생기고 새 문장이 하나 는다. Task 2의 홈 시험이 반대로 바뀐다(구역이 있고 카드는 0). 설계 §5-4 「자리만 잡은 것을 내지 않는다」와 「기록」의 선례와 어긋난다.
3. **소개 「일을 맡습니다」를 지금 문장 그대로**: Task 3을 통째로 뺀다. 105줄의 표시를 떼는 것만 남는다. 지금 문장은 서비스가 정해진 날 공개한다는 전제로 골랐다는 것을 받아들이는 선택이다.
4. **「일하는 방식」·「하지 않는 일」 글자를 남기고 숨긴다**: 표시 줄이 남아 공개 확인 grep이 막힌다. 공개 확인을 「운영 빌드에 나간 글자만 본다」로 바꿔야 한다(빌드 결과에서 표시 글자를 하나씩 찾는 스크립트).
5. **임시 서비스를 칸이나 폴더로 뺀다**: §1-2의 표.

### 1-10. 설계 §15의 항목

| §15 항목 | 이 묶음 | 어디서 |
|---|---|---|
| 화면 폭 320·390·768·1024·1440 | 걸린다 — 「준비 중」 목록 쪽, 소개 | Task 4의 `widths` 경로 |
| 「모션 줄이기」 | 회귀만 — 새 움직임이 없다. 띠 배경과 문의 한 줄의 등장은 그대로 | Task 5 Step 1 |
| 자바스크립트 끔 | 걸린다 — 「준비 중」 목록 쪽 | Task 4의 `no-js`·`js-guard`·`print` 경로 |
| 움직임 녹화 | 걸리지 않는다 — 홈 첫 화면을 바꾸지 않는다 | — |
| 글 주소 그대로 | 회귀 확인 | Task 5 Step 2 |
| Lighthouse 접근성과 성능 | 걸린다 — `/services/` | Task 5 Step 3 |
| 다듬기 검토 | 걸린다 — `/services/`의 짧아진 쪽 | Task 5 Step 4 |
| 병합 전 `/gate`, 병합 게이트 | 걸린다 | Task 5 Step 6 |

### 1-11. 브리프 나누기

**구현 브리프 하나**(Task 1~5). 작업이 작고 서로 이어진다(Task 4가 1~3을 전제로 파일을 지운다). 브리프를 띄우기 전에 §1-8의 문장 ①·②·③과 아래 「정해야 할 것」의 답이 있어야 한다 — 없으면 구현을 시작하지 않고 묻는다.

**정해야 할 것**(계획을 보고): 홈 「맡는 일」을 그리지 않는다(§1-1의 3) · 일하는 방식·하지 않는 일 글자를 지운다(6·7) · 소개 「일을 맡습니다」를 두 판으로(10) · `/services/`를 색인에 둔다(§1-4) · `intro`·`take`의 표시를 뗀다(§1-6) · 문의 화면은 그대로(11).

- **앞선 문서의 임시 가격**(0-2 끝): ㉮ 그대로 둔다(기본 — 「임시」라고 적힌 설계 기록이고, 문서에서 지워도 git 이력에 남는다) / ㉯ `release/homepage`의 첫 묶음 계획과 추린 설계에서 숫자만 「임시 값」으로 바꾼다(이력에는 남는다). ㉯를 고르면 구현 브리프에 문서 두 파일만 고치는 작업 하나가 는다(시험 없음. 검증은 그 작업의 diff가 가격 줄만 바꾸는지 보는 것 — 두 문서에는 가격 아닌 쉼표 숫자(파일 크기 등)도 있어 꼴 검사로는 못 가른다).

---

## Global Constraints

- 첫 묶음 계획의 「Global Constraints」를 모두 따른다. 아래는 이 묶음에서 자주 걸리는 것이다.
- 게이트는 **Node 24**: `npm ci && npm run lint && npm run type-check && npm run test:run && npm run build:production`. 운영 빌드가 Next의 업그레이드 권유로 처음 한 번 멈추면(rc 1) 같은 명령을 다시 돌린다. 권유된 업그레이드는 돌리지 않는다.
- 브랜치: `release/homepage`에서 딴 `feat/homepage-services-pending` → `release/homepage`로 PR → CI `test` 초록. `main`으로 PR을 열지 않는다. `main`·`release/homepage` 직접 푸시 금지. 병합·배포·Actions 수동 dispatch는 하지 않는다.
- 화면 글자는 구현 브리프가 넘긴 문장 그대로다. 새 문장을 짓지 않는다. 서비스 이름·가격·진행 순서를 적지 않는다.
- 서비스의 틀을 지우지 않는다: `lib/services.ts`, `app/services/[slug]/page.tsx`, `components/services/*`, `ServiceCard`, `__tests__/fixtures/services*`, 서비스 단위 시험은 남는다.
- 단위 시험은 실제 내용이 아니라 fixtures를 읽는다(`SERVICES_DIR`). `servicesDir()`는 부를 때마다 환경값을 읽으므로 `vi.stubEnv('SERVICES_DIR', …)`만으로 바뀐다(`resetModules` 필요 없음). `vi.stubEnv` 뒤에는 `afterEach(vi.unstubAllEnvs)`.
- e2e는 로컬 `--project=chromium`, 개발 서버는 실제 `content/services`를 읽는다. 돌리기 전 `lsof -iTCP:3000 -sTCP:LISTEN`이 비어 있어야 한다.
- e2e에서 「없다」를 단정할 때는 `getByRole`이 아니라 `locator('main h2', { hasText })` 같은 DOM 위치로 세고(스크롤 등장으로 숨은 요소를 `getByRole`은 세지 않는다), 같은 꼴의 「있다」 짝을 함께 둔다.
- 시험은 **실패를 먼저 보고**, 통과 뒤 **변이로 실패를 보인 뒤 복원**한다. 변이가 걸렸는지 `grep -c`로 먼저 본다(python 치환 권장). 새 파일의 변이는 `cp`로 떠 두고 되돌린 뒤 `grep`으로 원래 줄을 확인한다.
- 커밋 `<type>(<scope>): <subject>`, 도구 푸터 없음.

## Review Focus

1. **실제 서비스가 하나도 없는 날의 운영 빌드** — 빌드가 멈추지 않고, 임시 서비스의 가격·문장이 `out` 어디에도(HTML과 RSC 자료) 남지 않는다. → Task 1의 0건 빌드, Task 4의 `out` 전체 찾기(가격이 있을 때 실패를 먼저 본다).
2. **자리채움 주소** — `/services/__placeholder__/`가 사이트맵에 들어가거나 색인되지 않는다. → Task 1의 사이트맵 grep과 변이.
3. **임시 서비스 주소로 들어온 사람** — `/services/web-app-fix/`는 404다(빈 서비스 쪽이 아니다). → Task 4 e2e 「the old temporary service page is gone」.
4. **e2e가 404에서 공허하게 통과** — 지운 서비스 주소가 경로 목록에 남지 않고, 서비스가 생기면 저절로 다시 든다. → Task 4의 `servicePaths()`와 `--list` 확인.
5. **실제 서비스가 처음 들어오는 날** — 서비스 하나만 있고 원칙 문장이 아직 비어도 빈 「일하는 방식」 제목이 나가지 않고, 카드·「맡는 일」·소개의 `take`가 저절로 돌아온다. → Task 2의 `ServicesList` 빈 목록 시험, fixtures(서비스 둘) 쪽 시험, Task 3의 1건 시험.

---

### Task 1: 서비스가 없어도 빌드한다 — 자리채움 경로

**Files:**
- Modify: `app/services/[slug]/page.tsx`(`generateStaticParams`), `next-sitemap.config.mjs`(`exclude`), `__tests__/components/ServiceDetail.test.tsx`(「stops the build…」 교체), `app/work/[slug]/page.tsx:18`(주석만)

**Interfaces:**
- Produces: `generateStaticParams(): Promise<{ slug: string }[]>` — 서비스가 0건이면 `[{ slug: '__placeholder__' }]`, 아니면 지금과 같다. 자리채움 슬러그는 이 파일의 상수 `PLACEHOLDER_SLUG = '__placeholder__'`(블로그 쪽과 같은 이름). `generateMetadata`·페이지는 고치지 않는다 — 없는 슬러그는 이미 `robots: { index: false }`와 `notFound()`다.

- [ ] **Step 1: 실패하는 시험으로 바꾼다** (`ServiceDetail.test.tsx`의 `describe('page')`)

```ts
it('exports one placeholder path when there is no service (static export needs one route)', async () => {
  vi.stubEnv('SERVICES_DIR', emptyDir('no-services-'))
  expect(await generateStaticParams()).toEqual([{ slug: '__placeholder__' }])
})
// 'builds a page per fixture service'는 그대로 — fixtures에는 자리채움이 섞이지 않는다
// 자리채움의 noindex는 단위 시험으로 지키지 않는다: 출력의 noindex는 generateMetadata가 아니라
// app/not-found.tsx의 메타와 Next가 404에 넣는 값에서 온다(0-3). 가드는 Step 5의 HTML grep이다
```

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/components/ServiceDetail.test.tsx` → 새 시험 FAIL(`content/services에 서비스가 하나도 없다`를 던진다).
- [ ] **Step 3: 구현** — throw를 자리채움 반환으로 바꾸고 주석을 「서비스가 0개면 블로그처럼 자리채움 경로 하나(404)를 내보낸다 — 정적 export는 빈 목록을 받지 않는다」로. `next-sitemap.config.mjs`의 `exclude`에 `'/services/__placeholder__*'`(블로그 셋 아래, 같은 주석 줄에 「서비스」). `app/work/[slug]/page.tsx:18`의 주석 「서비스와 같은 까닭으로 자리채움 경로를 두지 않는다」는 근거가 틀린 문장이 되므로 「작업은 0건으로 공개하지 않는다 — 자리채움 경로를 두지 않는다」 꼴로 고친다(동작은 그대로).
- [ ] **Step 4: 통과와 변이** — 위 명령 PASS. 변이: `return [{ slug: PLACEHOLDER_SLUG }]`를 `return []`로 → 첫 시험 FAIL → 복원(`grep -c PLACEHOLDER_SLUG` 2).
- [ ] **Step 5: 0건 운영 빌드와 사이트맵** — 저장소 밖 빈 폴더 `EMPTY`로:

```bash
SERVICES_DIR=$EMPTY npm run build:production; echo rc $?          # rc 0 (권유로 rc 1이면 다시)
grep -c '__placeholder__' out/sitemap.xml                          # 0
grep -o '<loc>[^<]*/services/[^<]*</loc>' out/sitemap.xml          # /services/ 한 줄
grep -c 'content="noindex"' out/services/__placeholder__/index.html  # 1
```

변이: `exclude`의 서비스 줄을 지우고 같은 빌드 → `grep -c '__placeholder__' out/sitemap.xml`이 1 → 복원 → 다시 빌드해 0.
- [ ] **Step 6: Commit** — `feat(services): 서비스가 없어도 빌드한다 — 자리채움 경로와 사이트맵 제외`

### Task 2: 서비스 0건의 화면 — 목록의 「준비 중」 판, 홈은 그리지 않음

**Files:**
- Create: `components/services/ServicesList.tsx`, `__tests__/helpers/servicesCopy.ts`
- Modify: `content/site.ts`(`SERVICES_PAGE`), `lib/services.ts`(`servicesPending`), `app/services/page.tsx`, `__tests__/components/ServicesPage.test.tsx`, `__tests__/components/HomePage.test.tsx`, `__tests__/components/list-roles.test.tsx`

**Interfaces:**
- Consumes: Task 1(0건에서 빌드가 선다).
- Produces (`lib/services.ts`): `servicesPending(): boolean` — `getAllServices().length === 0`. 목록 쪽의 띠 문장·본문과 메타 설명이 **같은 이 판정 하나**를 부른다(따로 세면 한쪽만 어긋나도 시험이 못 잡는다).
- Produces (`content/site.ts`):
  - `SERVICES_PAGE`의 타입 선언(지금 17~23줄)에 `pendingLead: string`을 더하고, 값에 `pendingLead`(구현 브리프의 문장 ①). `principles: []`, `notDone: []`(글자를 지운다). `intro`의 `provisional`을 뗀다. `contactLine`은 브리프의 답대로(§1-6).
  - `export type ServicesCopy = typeof SERVICES_PAGE`. `SERVICES_PAGE`는 지금처럼 타입을 직접 적어 선언하므로(`principles: { title: string; body: Copy }[]`, `notDone: string[]`) 빈 배열과 시험의 fixture 문안이 같은 타입이다 — `as const`로 바꾸지 않는다.
- Produces (`components/services/ServicesList.tsx`): `ServicesList({ services, copy }: { services: Service[]; copy: ServicesCopy })` — 1건 이상일 때의 띠 아래 전부(카드 구역 → 「일하는 방식」 → 「하지 않는 일」 → `ContactLine`). 지금 `app/services/page.tsx`의 `<div className="home-sections">` 안을 옮긴다. `principles`·`notDone`이 비면 그 구역을 그리지 않는다.
- Produces (`__tests__/helpers/servicesCopy.ts`): `servicesCopy: ServicesCopy` — 원칙 넷(`원칙 1`~`원칙 4`, 본문 `본문 1`~)·하지 않는 일 둘(`하나`·`둘`), 나머지는 `SERVICES_PAGE`. `ServicesPage.test`와 `list-roles.test`가 함께 import한다(시험 파일끼리 import하지 않는다 — 그 파일의 describe가 한 번 더 돈다). `__tests__/helpers/`는 `*.test`가 아니라 시험으로 모이지 않는다.
- Produces (`app/services/page.tsx`): `generateMetadata()`의 `description` = `servicesPending()`이면 `pendingLead`, 아니면 `intro.text`. 페이지 = 띠(`lead`도 같은 가름) + 있으면 `ServicesList`, 없으면 `<div className="home-sections"><ContactLine text={SERVICES_PAGE.contactLine.text} /></div>`.

- [ ] **Step 1: 실패하는 시험**

```ts
// ServicesPage.test.tsx — HomePage.test와 같은 emptyDir 도우미, afterEach(vi.unstubAllEnvs), beforeEach import를 둔다
// 기존 'writes four working principles…'·'writes two things it does not do'는 ServicesList로 옮긴다
import { servicesCopy as copy } from '../helpers/servicesCopy'
describe('ServicesList', () => {
  it('writes four working principles as an unnumbered list', /* 기존 단정, render(<ServicesList services={getAllServices()} copy={copy} />) */)
  it('writes two things it does not do', /* 기존 단정 */)
  it('skips the principles and not-done sections while their lists are empty', () => {
    const { container } = render(<ServicesList services={getAllServices()} copy={{ ...copy, principles: [], notDone: [] }} />)
    expect([...container.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(['서비스 목록', copy.contactLine.text])
  })
})
describe('ServicesPage with no service', () => {
  beforeEach(() => vi.stubEnv('SERVICES_DIR', emptyDir('no-services-')))
  it('heads the band with the pending line, not the list line', () => {
    expect(SERVICES_PAGE.pendingLead).not.toBe(SERVICES_PAGE.intro.text)
    render(<ServicesPage />)
    expect(screen.getByRole('heading', { level: 1, name: '서비스' })).toBeTruthy()
    expect(screen.getByText(SERVICES_PAGE.pendingLead)).toBeTruthy()
    expect(screen.queryByText(SERVICES_PAGE.intro.text)).toBeNull()
  })
  // 회귀 시험 — 0건이면 ServicesList도 같은 DOM을 그리므로 이 시험은 0건 분기를 지키지 않는다(분기는 'heads…'·'describes…'가 지킨다)
  it('draws only the contact line under the band', () => {
    const { container } = render(<ServicesPage />)
    expect([...container.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([SERVICES_PAGE.contactLine.text])
    expect(screen.getAllByRole('link').map(href).filter((h) => h.startsWith('/services/'))).toEqual([])
    expect(screen.getAllByRole('link').filter((a) => href(a) === '/contact')).toHaveLength(1)
  })
  it('describes the page with the pending line', () => {
    expect(generateMetadata().description).toBe(SERVICES_PAGE.pendingLead)
  })
})
// 기존 fixtures 쪽 시험(카드 차례, 카드 이름, 첫 화면 카드, 문의 링크 하나, h1)은 그대로 — 서비스 둘일 때의 회귀
it('describes the page with the list line while services exist', () => {
  expect(generateMetadata().description).toBe(SERVICES_PAGE.intro.text)
})

// HomePage.test.tsx
it('has no 맡는 일 section while there is no service', async () => {
  vi.stubEnv('SERVICES_DIR', emptyDir('no-services-'))
  render(await Home())
  expect(screen.queryByRole('heading', { name: '맡는 일' })).toBeNull()
  expect(screen.queryByText('서비스 전체 보기')).toBeNull()
  expect(screen.getByRole('heading', { name: '직접 만들어 운영하는 것' })).toBeTruthy()
})
it('draws 맡는 일 once a service exists', async () => {
  render(await Home())
  expect(screen.getByRole('heading', { name: '맡는 일' })).toBeTruthy()
})
```

`list-roles.test.tsx`에 `ServicesList`·`getAllServices`·`servicesCopy` import를 더하고 `views`에 `render(<ServicesList services={getAllServices()} copy={servicesCopy} />)`를 더한다. 같은 파일의 `aboutRoles(...)` 호출은 Task 3에서 둘째 인자를 받는다 — 실제 원칙이 비어 `.principles`·`.not-done`이 화면에서 사라져도 목록 역할 가드가 그 둘을 본다.

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/components/ServicesPage.test.tsx __tests__/components/HomePage.test.tsx __tests__/components/list-roles.test.tsx` → `ServicesList` 모듈 없음·`pendingLead` 없음으로 FAIL. 홈 두 시험은 구현 전에도 통과한다(지금 코드가 이미 그렇다 — Step 4의 변이로 공허하지 않음을 보인다).
- [ ] **Step 3: 구현** — 위 Interfaces대로. `ServicesList`의 카드 구역은 지금처럼 스크롤 등장을 걸지 않는다(첫 화면 안).
- [ ] **Step 4: 통과와 변이** — 위 명령 PASS, `npm run type-check` rc 0. 변이 넷, 각각 복원 뒤 `grep`으로 원래 줄 확인:
  1. `servicesPending()`이 늘 `false`를 돌려주게 → 「heads the band…」·「describes the page with the pending line」 FAIL(「draws only…」는 통과 — 회귀 시험이라 그렇다).
  2. `app/services/page.tsx`의 `generateMetadata`만 늘 `intro.text`를 쓰게 → 「describes the page with the pending line」 FAIL. 쪽 본문의 띠만 늘 `intro.text`를 쓰게 → 「heads the band…」 FAIL.
  3. `ServicesList`의 `principles` 빈 목록 가름을 지움 → 「skips the principles…」 FAIL(빈 「일하는 방식」 제목). `notDone` 가름을 지움 → 같은 시험 FAIL(빈 「하지 않는 일」 제목).
  4. `components/home/HomeServices.tsx`의 `if (services.length === 0) return null`을 지움 → 「has no 맡는 일 section…」 FAIL.
- [ ] **Step 5: Commit** — `feat(services): 서비스가 없으면 목록은 「준비 중」 문장과 문의 한 줄만`

### Task 3: 소개 「일을 맡습니다」의 두 판

**Files:**
- Modify: `content/site.ts`(`ABOUT_PAGE.roles`), `lib/about.ts`, `app/about/page.tsx`, `__tests__/lib/about.test.ts`, `__tests__/components/AboutPage.test.tsx`

**Interfaces:**
- Produces: `ABOUT_PAGE`의 타입 선언(지금 83줄 `Record<'make' | 'take' | 'record' | 'recordUpcoming', AboutRole>`)에 `'takeUpcoming'`을 더하고, 값에 `takeUpcoming: AboutRole`(구현 브리프의 문장 ③, 표시 없음). `take.body`의 `provisional`을 뗀다.
- Produces: `aboutRoles(publishedPosts: number, services: number): AboutRole[]` → `[make, services > 0 ? take : takeUpcoming, publishedPosts > 0 ? record : recordUpcoming]`. `app/about/page.tsx`는 `getAllServices().length`를 넘긴다. 다른 호출은 둘째 인자를 넘기도록 고친다 — `AboutPage.test.tsx`의 `aboutRoles(1)`들과 `list-roles.test.tsx`의 호출(`grep -rn 'aboutRoles(' __tests__`로 모두 찾는다). 타입 검사가 빠진 호출을 잡는다(`npm run type-check`).

- [ ] **Step 1: 실패하는 시험**

```ts
// about.test.ts — leads(n)은 leads(n, s)로
const leads = (n: number, s: number) => aboutRoles(n, s).map((r) => r.lead)
it('writes the pending take line while there is no service', () => {
  expect(ABOUT_PAGE.roles.takeUpcoming.body.text).not.toBe(ABOUT_PAGE.roles.take.body.text)
  expect(aboutRoles(1, 0)[1]).toBe(ABOUT_PAGE.roles.takeUpcoming)
})
it('writes the take line once a service exists', () => {
  expect(aboutRoles(1, 1)[1]).toBe(ABOUT_PAGE.roles.take)
  expect(aboutRoles(0, 2)[1]).toBe(ABOUT_PAGE.roles.take)
})
it('leaves no provisional mark in the about copy', () => {  // 'marks only the service sentence provisional'을 바꿈
  expect(Object.entries(ABOUT_PAGE.roles).filter(([, r]) => r.body.provisional).map(([k]) => k)).toEqual([])
})
// 기존 기록 시험 셋은 둘째 인자 1로

// AboutPage.test.tsx — describe('about page')
it('writes the pending take line on a build with no service', async () => {
  vi.stubEnv('SERVICES_DIR', emptyDir('no-services-'))
  render(await AboutPage())
  expect(screen.getByText(ABOUT_PAGE.roles.takeUpcoming.body.text)).toBeTruthy()
  expect(screen.queryByText(ABOUT_PAGE.roles.take.body.text)).toBeNull()
})
it('writes the take line when services exist', async () => {
  render(await AboutPage()) // 기본 SERVICES_DIR = fixtures(둘)
  expect(screen.getByText(ABOUT_PAGE.roles.take.body.text)).toBeTruthy()
})
```

- [ ] **Step 2: 실패 확인** — `npx vitest run __tests__/lib/about.test.ts __tests__/components/AboutPage.test.tsx` → FAIL(`takeUpcoming`이 `undefined`라 단정이 깨진다 — vitest는 타입을 지우므로 인자 수로는 실패하지 않는다).
- [ ] **Step 3: 구현** — 위 Interfaces대로.
- [ ] **Step 4: 통과와 변이** — PASS, `npm run type-check` rc 0. 변이: `services > 0` → `services >= 0` → 「pending take line」 둘 FAIL → 복원(`grep -c 'services > 0' lib/about.ts` 1).
- [ ] **Step 5: Commit** — `feat(about): 서비스가 없으면 「일을 맡습니다」의 준비 중 판`

### Task 4: 임시 서비스를 내린다 — 파일 지움, e2e 경로, 운영 빌드 찾기

**Files:**
- Delete: `content/services/web-app-fix.mdx`
- Create: `e2e/helpers/services.ts`, `e2e/services-pending.spec.ts`
- Modify: `e2e/widths.spec.ts`, `e2e/no-js.spec.ts`, `e2e/js-guard.spec.ts`, `e2e/print.spec.ts`, `e2e/hover.spec.ts`

**Interfaces:**
- Consumes: Task 1~3.
- Produces (`e2e/helpers/services.ts`): `servicePaths(): string[]` — `['/services/', ...]` 뒤에 `content/services/*.mdx`의 파일 이름마다 `/services/<이름>/`. 폴더가 없으면 `['/services/']`. 경로 목록 넷은 하드코딩한 `'/services/'`, `'/services/web-app-fix/'` 대신 `...servicePaths()`를 쓴다(`widths`는 기존 `new Set`이 중복을 걷는다).

- [ ] **Step 1: 빌드 찾기의 RED — 지우기 전에** — `npm run build:production` 뒤 0-2의 검사 A·B를 그대로 돌린다(`$TMP`는 저장소 밖 폴더). → A·B 모두 줄이 나온다(0-2 표의 「지금」 행 — Task 2 뒤라 「일하는 방식」 글자는 없으므로 A는 `out/services/`에서 카드 쪽 글자만 잡는다). 이것이 Step 5의 검증이 「임시 서비스가 남아 있으면 실패한다」는 증거다. 검사 A는 파일을 기준 커밋에서 읽으므로 파일을 지운 뒤에도 같은 패턴으로 돈다. 지우기 전에 `cp content/services/web-app-fix.mdx "$TMP/"`로 떠 둔다(Step 4의 변이에 쓴다).

- [ ] **Step 2: 실패하는 e2e** — `e2e/services-pending.spec.ts`(실제 `content/`를 읽는 개발 서버, 서비스 0건을 전제로 한다):

```ts
import { SERVICES_PAGE, ABOUT_PAGE } from '../content/site'

test('the services list says it is pending and leads to contact', async ({ page }) => {
  const res = await page.goto('/services/')
  expect(res!.status()).toBe(200)
  await expect(page.locator('main h1')).toHaveText('서비스')
  await expect(page.locator('.page-band p')).toHaveText(SERVICES_PAGE.pendingLead)
  await expect(page.locator('main .svc-card')).toHaveCount(0)
  await expect(page.locator('main h2')).toHaveText([SERVICES_PAGE.contactLine.text])
  await expect(page.locator('main').getByRole('link', { name: '문의하기' })).toHaveAttribute('href', /^\/contact\/?$/)
})
test('the old temporary service page is gone', async ({ page }) => {
  const res = await page.goto('/services/web-app-fix/')
  expect(res!.status()).toBe(404)
  await expect(page.locator('main h1')).toHaveText('페이지를 찾을 수 없습니다')
})
test('the home draws no 맡는 일 section but keeps the services tab', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main h2', { hasText: '맡는 일' })).toHaveCount(0)
  await expect(page.locator('main h2', { hasText: '직접 만들어 운영하는 것' })).toHaveCount(1)
  await expect(page.locator('main a[href^="/services/"]')).toHaveCount(0)
  await expect(page.locator('#site-nav-tabs a[href^="/services"]')).toHaveCount(1)
})
test('the about page writes the pending take line', async ({ page }) => {
  await page.goto('/about/')
  await expect(page.locator('main', { hasText: ABOUT_PAGE.roles.takeUpcoming.body.text })).toHaveCount(1)
  await expect(page.locator('main', { hasText: ABOUT_PAGE.roles.take.body.text })).toHaveCount(0)
})
```

`hover.spec.ts`의 카드 이름 `/막힌 웹·앱/` 둘을 홈의 작업 카드 `/온도비치/`로 바꾼다(`a.card:hover` 규칙은 두 카드에 같다).

`npx playwright test e2e/services-pending.spec.ts --project=chromium` → 임시 파일이 아직 있어 넷 다 FAIL(띠 문장, 카드 1, 200, 「맡는 일」 1, `take` 문장).

- [ ] **Step 3: 구현** — `git rm content/services/web-app-fix.mdx`. `e2e/helpers/services.ts`를 만들고 경로 목록 넷을 바꾼다.
- [ ] **Step 4: e2e 통과와 공허 점검**
  - `npx playwright test e2e/services-pending.spec.ts e2e/hover.spec.ts e2e/widths.spec.ts e2e/no-js.spec.ts e2e/js-guard.spec.ts e2e/print.spec.ts e2e/band.spec.ts --project=chromium` → PASS.
  - `npx playwright test --list --project=chromium | grep -c 'web-app-fix'` → 0, `… | grep -c '/services/'` → 0보다 큼(목록 쪽은 남는다).
  - 변이 ①: Step 1에서 뜬 사본을 `content/services/`에 잠깐 되돌려 놓고 3000번 서버가 없는지 본 뒤 `services-pending.spec.ts` → FAIL, `--list`에 `web-app-fix` 경로가 다시 든다(`servicePaths()`가 자료를 따른다) → 파일을 지우고 `git status`로 확인.
  - 변이 ②: `app/globals.css`의 `a.card:hover` 규칙을 지움 → `hover.spec.ts` 「a fine pointer raises the card ring」 FAIL → 복원.
- [ ] **Step 5: 빌드 찾기의 GREEN**

```bash
npm run build:production
grep -rlF -f "$TMP/temp-pat.txt" out; echo rc $?                 # 검사 A: 출력 없음, rc 1
grep -rlE '[0-9]{1,3}(,[0-9]{3})+원' out; echo rc $?               # 검사 B: 출력 없음, rc 1
grep -rl 'web-app-fix' out; echo rc $?                             # 주소도 0, rc 1
ls out/services                                                  # __placeholder__/ 와 index.html·index.txt·__next.*.txt — 서비스 이름의 폴더가 없다
grep -o '<loc>[^<]*/services/[^<]*</loc>' out/sitemap.xml        # /services/ 한 줄
grep -cF "$PENDING_LEAD" out/services/index.html                 # 1 이상 (브리프의 문장 ①)
grep -cF "$TAKE_UPCOMING_BODY" out/about/index.html              # 1 이상 (문장 ③의 body)
# 문장에 ' & < > " 가 있으면 HTML에서 이스케이프되어 0이 나올 수 있다 — 그때는 그 글자 앞까지 잘라 찾는다
```

- [ ] **Step 6: Commit** — 파일 지움과 e2e를 한 커밋으로: `feat(services): 임시 서비스를 내린다 — 서비스 0건, e2e 경로는 자료를 따른다`

### Task 5: 검증과 공개 전 목록 (설계 §15)

**Files:**
- Modify: `e2e/motion.spec.ts`(`/services/`의 띠 멈춤·움직임 짝)

- [ ] **Step 1: 모션 줄이기 회귀** — `npx playwright test e2e/motion.spec.ts --project=chromium` PASS. `/services/`의 띠 캔버스를 `motion.spec.ts`의 작업 목록 시험과 같은 방법으로 **짝으로** 잰다: 모션 줄이기에서 멈춘다 · 모션 줄이기 없이는 움직인다(멈춤만 재면 캔버스가 아무것도 그리지 않아도 통과한다). `motion.spec.ts`의 작업 목록 시험 둘(「the work list band canvas stands still」·「without reduced motion the work list band canvas moves」)과 같은 꼴로 `/services/` 시험 둘을 더한다 — 두 시험이 반대로 갈리는 것이 공허하지 않다는 증거다.
- [ ] **Step 2: 글 주소와 링크 해소** — `npm run check:routes` → 차이 없음, rc 0(차이가 나면 기준본을 다시 만들지 않고 질문). 운영 빌드 뒤:

```bash
grep -rhoE 'href="/services/[^"#?]*' out --include=*.html | sed 's/^href="//' | sort -u | while read p; do test -f "out${p%/}/index.html" && echo "ok $p" || echo "MISSING $p"; done
```

→ `ok /services/`만. 공허하지 않음: `out/services/index.html`을 잠깐 옮겨 `MISSING /services/`를 본 뒤 되돌린다.
- [ ] **Step 3: e2e 전체와 Lighthouse** — `npx playwright test --project=chromium` → 실패 0(건수와 건너뜀을 PR에). 운영 빌드를 `python3 -m http.server 4173 -d out`으로 띄워(PID를 적고 끝나면 그 PID만 끈다) `/services/` 모바일·데스크톱 Lighthouse: 접근성·SEO 점수, LCP·CLS. 메타 설명이 「준비 중」 문장인지.
- [ ] **Step 4: 다듬기 검토** — `make-interfaces-feel-better` full로 `/services/`(띠 + 문의 한 줄만 남은 짧은 쪽: 바닥까지의 빈 공간, 문의 한 줄의 위 여백)와 소개 「하는 일」을 보고 고친 것과 남긴 것을 PR에.
- [ ] **Step 5: 검토용 캡처** — 같은 서버에서 저장소 밖 폴더(`SHOTS_DIR`, 구현 브리프가 정한다)에 `/services/` 390×844·1440×900, `/` 1440×900 전체(「맡는 일」이 없는 홈), `/about/` 390×844. 커밋하지 않는다.
- [ ] **Step 6: 게이트** — Node 24로 `npm ci && npm run lint && npm run type-check && npm run test:run && npm run build:production` → rc 0. 그다음 `/gate`.
- [ ] **Step 7: 공개 전 목록** — `grep -rn "provisional: true" content/` 결과를 PR 본문에 붙인다 → 작업 둘(`content/site.ts`의 `WORK_PAGE.lead`, `content/work/ondobeach.mdx`)만이어야 한다(§1-6). 서비스 쪽 줄이 남아 있으면 PR을 열지 않고 질문.
- [ ] **Step 8: Commit** — `test(services): 「준비 중」 목록 쪽의 모션 줄이기 시험`

---

## 실기기로 볼 축 (구현 때)

1. **짧아진 서비스 쪽** — 휴대폰(320~390)에서 `/services/`가 띠와 문의 한 줄만으로 끝날 때 바닥이 화면 가운데 떠 보이지 않는지, 「문의하기」를 손가락으로 누르기 쉬운지.
2. **탭과 쪽의 이어짐** — 메뉴를 펼쳐 「서비스」를 누르면 「준비 중」 문장이 첫 화면에 바로 읽히는지(띠의 점 무리 위 글자 대비).
3. **소개 「하는 일」** — 새 둘째 항목의 줄바꿈(한국어 낱말 중간 끊김, 끝줄 한 낱말).
4. **공유 카드** — 메신저에 `/services/` 주소를 붙였을 때 설명이 「준비 중」 문장으로 나오는지.

## 공개 전 확인 목록에 더할 것

- 운영 빌드에 임시 서비스의 글자와 금액이 없다: 0-2의 검사 A·B가 빈 것(서비스가 들어온 뒤의 공개라면 B는 새 금액을 보여야 한다).
- 사이트맵에 `__placeholder__`가 없다(`grep -c '__placeholder__' out/sitemap.xml` → 0).
- `/services/`가 「준비 중」 문장을 보인다(서비스가 들어왔으면 카드를 보인다).

## 실제 서비스로 되돌릴 때 (이 계획 밖, 다음 일)

손이 가는 곳은 자료뿐이다. 화면 코드는 고치지 않는다.

1. `content/services/<이름>.mdx`를 서비스마다 하나 더한다(`provisional` 없이). 건수가 1 이상이 되면 홈 「맡는 일」, 목록 카드·`intro` 띠 문장·메타 설명, 서비스별 페이지, 사이트맵 항목, 소개의 `take`, e2e 경로(`servicePaths()`)가 저절로 돌아오고 자리채움 경로는 사라진다.
2. `SERVICES_PAGE.principles`·`notDone`에 실제 서비스의 원칙과 하지 않는 일을 넣는다(비어 있으면 구역이 없다 — 빈 제목은 나가지 않는다).
3. `SERVICES_PAGE.intro`와 `ABOUT_PAGE.roles.take`가 실제 서비스와 맞는지 다시 본다(이 묶음에서 표시를 뗐다).
4. 검증: 운영 빌드에서 새 가격이 카드·서비스별 페이지에 나오는지, `grep -c '__placeholder__' out/sitemap.xml` 0, `services-pending.spec.ts`는 서비스가 생기면 실패하므로 지우거나 「있음」 판으로 바꾼다.
