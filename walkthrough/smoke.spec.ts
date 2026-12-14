import { expect, test } from '@playwright/test'
import { shoot } from './shoot.ts'

test('shoots the sign-in screen', async ({ page }, testInfo) => {
  await page.goto('/sign-in')
  await expect(page.getByRole('heading').first()).toBeVisible()
  await shoot(page, testInfo, 'smoke', 'sign-in')
})
