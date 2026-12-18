# CLAUDE.md

Next.js 16 (App Router, 정적 export) + React 19 + TypeScript + Tailwind 4 + MDX(next-mdx-remote) 블로그. GitHub Pages 배포.

## 명령

- `npm run dev` — 개발 서버
- `npm run lint` · `npm run type-check`
- `npm run test:run` — vitest 단위 테스트 (`npm run test:e2e`는 Playwright e2e. PR의 CI는 `test` 잡과 따로 `e2e` 잡들로 돌린다 — 병합 게이트 절)
- `npm run build:production` — 정적 빌드(`out/`) + sitemap·RSS
- `npm run test:e2e:static` — 운영 빌드에서만 뜻이 있는 e2e(`E2E_STATIC`을 적은 시험 파일)를 빌드 → 정적 서버 → 시험 → 내리기까지 한 명령으로. 건너뜀이 하나라도 있으면 실패. 3000번 포트가 비어 있어야 한다

## 글 작성 (`content/posts/**/*.mdx`)

슬러그는 하위 폴더와 무관하게 **파일명**이다. frontmatter:

- 필수: `title`, `description`(150자 이내), `date`(`"YYYY-MM-DD"` — 따옴표로 문자열), `tags`(배열)
- 선택: `series`, `seriesOrder`(숫자), `seriesSlug`(영문 소문자·숫자·하이픈, 같은 시리즈 글은 같은 값), `coverImage`, `draft`(기본 false)

## 테스트

단위 테스트는 실제 글이 아니라 `__tests__/fixtures/posts`를 읽는다 — vitest 설정이 `POSTS_DIR`을 그쪽으로 지정한다(`lib/mdx.ts`·`lib/toc.ts`가 이 변수를 우선, 없으면 `content/posts`). 실제 글을 추가·삭제해도 테스트가 깨지지 않아야 한다. `DRAFTS_DIR`은 `__tests__/fixtures/drafts`를 가리킨다(초안 폴더 기본값 `content/drafts`, 개발 모드 또는 `INCLUDE_DRAFTS=1`에서만 읽는다).

## 브랜치

GitHub Flow: main에서 브랜치 → PR → CI 초록 → 병합. main 직접 푸시 금지. main 푸시는 곧 배포다.

## 병합 게이트

병합 전 아래가 rc 0이어야 한다(첫 줄은 CI `test` 잡이 같은 순서로 돈다. 둘째 줄은 PR을 푸시하고 체크가 다 끝난 뒤에 돌린다):

```
npm ci && npm run lint && npm run type-check && npm run test:run && npm run build:production
gh pr checks <PR번호>
```

`gh pr checks`는 체크가 **전부 초록일 때만** rc 0이다(하나라도 실패면 1, 진행 중이면 8). 체크에는 `test`와 별개 잡인 e2e 넷 — `e2e (chromium)` · `e2e (webkit)` · `e2e (Mobile Safari)`(개발 서버, 프로젝트마다 한 잡)와 `e2e (production build)`(`npm run test:e2e:static`) — 이 들어 있다. main 브랜치 보호의 필수 체크는 `test` 하나이고 release/homepage에는 보호가 없어 GitHub가 e2e 실패로는 병합을 막지 않는다 — 막는 것은 이 명령이다.

재시도(CI는 2회) 끝에 통과한 시험은 실행 요약과 경고 주석에 이름이 남는다. firefox · Mobile Chrome은 CI에 없다. e2e 잡은 대체 글꼴 시험 때문에 러너의 시스템 글꼴을 안드로이드 조합(Roboto · Noto Sans CJK KR)으로 맞추고, 안 맞으면 그 글꼴 단계가 실패한다(워크플로 주석). 같은 일을 로컬에서 하려면 `npx playwright test --project=<이름>` — 재시도 0 · 기본 워커 · macOS 글꼴이라 CI와 같은 조건은 아니다.
