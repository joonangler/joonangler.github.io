import { test, expect } from '@playwright/test'

test.use({ javaScriptEnabled: false })

test('the post list shows its first page without scripts', async ({ page }) => {
  await page.goto('/posts/')
  await expect(page.getByRole('heading', { name: '모든 요소를 담은 글' })).toBeVisible()
  await expect(page.getByText('Loading posts...')).toHaveCount(0)
})
