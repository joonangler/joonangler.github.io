import path from 'path'
import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright E2E 테스트 설정
 * Next.js 블로그 프로젝트용
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',

  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },
  ],

  // E2E_STATIC=1(npm run test:e2e:static)이면 운영 빌드를 띄우는 쪽이 3000번을 쥐고 있으므로 개발 서버를 띄우지 않는다
  webServer: process.env.E2E_STATIC ? undefined : {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
    // 개발 서버는 .env.production을 읽지 않는다 — 문의 화면의 주소 칸이 그려지도록 자리 주소를 준다.
    // 글은 실제 content가 아니라 e2e fixtures를 읽는다(로컬 초안 유무에 결과가 달라지지 않게). 3000번에 다른 서버가 떠 있으면 env가 먹지 않는다(reuseExistingServer).
    env: {
      NEXT_PUBLIC_AUTHOR_EMAIL: 'someone@example.com',
      // 채널 줄(소개·문의·바닥)이 그려지도록 GitHub 자리 주소를 준다 — 운영에는 .env.production의 값이 있다
      NEXT_PUBLIC_GITHUB_URL: 'https://github.com/example',
      // 글쓴이 기본값이 영어('Blog Author')라 운영과 같은 값(.env.production)을 준다
      NEXT_PUBLIC_AUTHOR_NAME: 'Joonangler',
      POSTS_DIR: path.resolve('e2e/fixtures/posts'),
      DRAFTS_DIR: path.resolve('e2e/fixtures/drafts'),
    },
  },
})
