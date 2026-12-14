import { expect, test } from '@playwright/test'
import { shoot } from './shoot.ts'

// Flow 1, part 1: a new owner signs up, lands in the cabinet, looks at the
// settings and sets the working hours. A fresh email each run, no seed needed.
// The back lets 10 sign-ups an hour from one address and a run spends 2: after
// five runs wait an hour (or restart the back, the count is in its memory).
const flow = 'onboarding'
// The address is made from the name on the sign-up page (see signUp/slug.ts).
const slugOf = (name: string) => `studiya-krasoty-${name.split(' ').pop()}`

// The page asks for 32 days of times, the back allows 31 (finding 00.1 of book.md,
// fix F0 of the plan): the request is trimmed so that the page opens.
test.beforeEach(async ({ page }) => {
  await page.route('**/api/public/businesses/*/slots*', async (route) => {
    const url = new URL(route.request().url())
    const from = url.searchParams.get('from')
    if (from) {
      const last = new Date(`${from}T00:00:00Z`)
      last.setUTCDate(last.getUTCDate() + 30)
      url.searchParams.set('to', last.toISOString().slice(0, 10))
    }
    await route.continue({ url: url.toString() })
  })
})

test('sign up, first cabinet screen, settings, hours', async ({
  page,
}, testInfo) => {
  const stamp = `${Date.now()}`.slice(-8)
  const email = `owner+${stamp}${testInfo.project.name}@example.com`

  await page.goto('/sign-up')
  await expect(
    page.getByRole('heading', { name: 'Создайте аккаунт' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, 'sign-up-account')

  await page.getByLabel('Ваше имя').fill('Анна Новая')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill('long enough pass')
  await page.getByLabel('Пароль', { exact: true }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Ваш бизнес' })).toBeVisible()
  await shoot(page, testInfo, flow, 'sign-up-business')

  const businessName = `Студия красоты ${stamp}${testInfo.project.name}`
  await page.getByLabel('Название бизнеса').fill(businessName)
  await shoot(page, testInfo, flow, 'sign-up-business-filled')
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await expect(page).toHaveURL('/')
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'cabinet-first')

  // The account is made in English whatever the page said (finding in onboarding.md):
  // the cabinet speaks English from here on, and so does the spec.
  await page.goto('/settings')
  await expect(
    page.getByRole('heading', { name: 'Business settings' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, 'settings')

  await page.goto('/schedule')
  await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'schedule-new')

  // What the page says to do: «Add one on the Team page».
  await page.goto('/team')
  await expect(page.getByRole('heading', { name: 'Team' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'team-new')
  await page.getByRole('button', { name: /master too/ }).click()
  await expect(page.getByRole('button', { name: /master too/ })).toHaveCount(0)
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'team-self-master')

  await page.goto('/schedule')
  await expect(page.getByRole('group', { name: 'Monday' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'schedule-master')

  // Hours: a weekday is switched on and saved.
  await page.getByRole('group', { name: 'Monday' }).getByRole('switch').click()
  await shoot(page, testInfo, flow, 'schedule-monday-on')
  const save = page.getByRole('button', { name: 'Save' }).first()
  await save.click()
  await expect(save).toBeDisabled()
  await shoot(page, testInfo, flow, 'schedule-saved')

  // What the owner would send a client: the booking page of this business.
  const slug = slugOf(businessName)
  await page.goto(`/book/${slug}`)
  await expect(page.getByRole('heading').first()).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'own-booking-page')
})
