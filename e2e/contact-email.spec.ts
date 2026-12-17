import { test, expect } from '@playwright/test'

// 소개 프로필 띠의 「이메일」 — 운영 빌드는 .env.production의 주소를 굽는다(개발 서버는 자리 주소를 받는다).
// 그래서 운영 빌드(E2E_STATIC=1)에서만 뜻이 있다: `npm run test:e2e:static`.
// 주소 값은 시험에 적지 않는다 — 「메일 꼴이고 자리 주소가 아니다」, 「화면 글에 주소가 없다」, 「복사한 글자가 링크의 주소와 같다」만 단정한다.
// 실패 메시지에 주소가 찍히지 않도록 단정은 참/거짓으로만 한다.
test.skip(!process.env.E2E_STATIC, '운영 빌드(E2E_STATIC=1)에서만 의미가 있다')

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PLACEHOLDER = /[@.]example\.(com|org|net)$|^(someone|your\.email|name|user)@/i

test('the about page links a real address behind the word 이메일, and the word copies it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/about/')
  await page.waitForLoadState('networkidle') // 하이드레이션 전에 누르면 단추가 아무 일도 하지 않는다

  const link = page.locator('main .about-links a[href^="mailto:"]')
  await expect(link).toHaveCount(1)
  const address = (await link.getAttribute('href'))!.replace(/^mailto:/, '')
  expect(MAIL.test(address), 'the link address is mail-shaped').toBe(true)
  expect(PLACEHOLDER.test(address), 'the link address is not a placeholder').toBe(false)
  expect((await page.locator('main').innerText()).includes(address), 'the address is not shown as text').toBe(false)

  const word = page.getByRole('button', { name: '이메일 주소 복사', exact: true })
  await expect(word).toHaveCount(1)
  await word.click()
  await expect(page.locator('main .about-links [role="status"]')).toHaveText('메일 주소를 복사했습니다')
  await expect(page.locator('main .email-word__button')).toHaveText('복사했습니다')
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied === address, 'the copied text equals the linked address').toBe(true)
  await expect(page.locator('main .email-word__button')).toHaveText('이메일', { timeout: 4000 }) // 잠깐 뒤 돌아온다
})
