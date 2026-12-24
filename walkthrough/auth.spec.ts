import { expect, test } from '@playwright/test'
import { shoot } from './shoot.ts'

// Flow 5, part: sign in, sign out, forgotten password, language.
// Needs the back with the QA seed (owners with password qa-pass-1234).
// The back's mail is not reachable from here, so the reset link is shot with
// a made-up token: a malformed one and a well-formed one the back doesn't know.
const flow = 'auth'
// The back counts 5 password checks per account per 15 minutes, right or wrong.
// A run spends 2 per owner (a wrong password, then the right one), so two runs fit
// in a window and the third gets «too many attempts»; each project has its own owner
// so that phone and desk don't share the count.
const ownerOf = (project: string) =>
  project === 'phone' ? 'owner2.qa@example.com' : 'owner4.qa@example.com'

test('sign in, sign out, forgot password', async ({ page }, testInfo) => {
  const phone = testInfo.project.name === 'phone'
  const email = ownerOf(testInfo.project.name)

  await page.goto('/sign-in')
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()
  await shoot(page, testInfo, flow, 'sign-in')

  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill('wrong-password')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page.getByText('Неверный email или пароль')).toBeVisible()
  await shoot(page, testInfo, flow, 'sign-in-wrong-password')

  await page.getByLabel('Пароль', { exact: true }).fill('qa-pass-1234')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page).toHaveURL('/today')
  await expect(page.getByRole('heading').first()).toBeVisible()
  await shoot(page, testInfo, flow, 'cabinet-after-sign-in')

  if (phone) {
    await page.getByRole('button', { name: 'Меню' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await shoot(page, testInfo, flow, 'menu')
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Выйти' })
      .click()
  } else {
    await page.getByRole('button', { name: 'Выйти' }).click()
  }
  await expect(page).toHaveURL(/\/sign-in/)

  await page.getByRole('link', { name: 'Забыли пароль?' }).click()
  await expect(page).toHaveURL(/forgot-password/)
  await shoot(page, testInfo, flow, 'forgot-password')

  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Отправить ссылку' }).click()
  await expect(page.getByText(/мы отправили на него ссылку/)).toBeVisible()
  await shoot(page, testInfo, flow, 'forgot-password-sent')

  await page.goto('/reset-password?token=not-a-real-token')
  await shoot(page, testInfo, flow, 'reset-link-malformed')

  await page.goto(`/reset-password?token=${'A'.repeat(43)}`)
  await page.getByLabel('Новый пароль').fill('some-new-password')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText(/устарела|недействительна/)).toBeVisible()
  await shoot(page, testInfo, flow, 'reset-link-unknown')
})

// Needs no sign-in, so it spends none of the back's password checks. Rerun the whole
// file, not this test alone: a new run starts the flow's folder of shots afresh
// (walkthrough/shoot.ts), and the other test's shots would be gone.
test('language switch', async ({ page }, testInfo) => {
  await page.goto('/sign-in')
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()
  await page.getByRole('button', { name: /Язык/ }).click()
  await shoot(page, testInfo, flow, 'language-open', { fullPage: false })
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await shoot(page, testInfo, flow, 'sign-in-english')

  await page.getByRole('button', { name: /Language/ }).click()
  await page.getByRole('button', { name: 'Русский' }).click()
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible()
})
