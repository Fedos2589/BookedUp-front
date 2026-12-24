import { expect } from '@playwright/test'
import type { BrowserContext, Page } from '@playwright/test'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

// The back counts 5 password checks per account per 15 minutes, so the session is
// kept in a file (not committed, next to the shots) and signing in happens only
// when it is gone or over.
export async function signIn(page: Page, project: string) {
  const file = join('walkthrough', 'shots', `.session-${project}.json`)
  if (existsSync(file)) {
    const saved = JSON.parse(readFileSync(file, 'utf8')) as {
      cookies: Parameters<BrowserContext['addCookies']>[0]
    }
    await page.context().addCookies(saved.cookies)
    // Ask the back itself: right after `goto` the app has not yet redirected an
    // expired session to /sign-in, so the address would still look signed in.
    if ((await page.request.get('/api/me')).ok()) return
  }
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill('owner.qa@example.com')
  await page.getByLabel('Пароль', { exact: true }).fill('qa-pass-1234')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page).toHaveURL('/today')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(await page.context().storageState()))
}
