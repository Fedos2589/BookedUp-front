import { execFileSync } from 'node:child_process'
import { expect, type Page, test } from '@playwright/test'
import { shoot } from './shoot.ts'

// Flow 4, part 1: a client books on a phone. Phone only (the epic's decision).
// Needs the back with the QA seed (`npm run qa -- seed` in BookedUp-back).
// The phone is confirmed in the Telegram bot, which a spec has no access to: it does
// what the bot does through `npm run qa -- confirm <phone>` of the back. A phone of
// its own per run, so the limit of upcoming bookings per client is never reached.
// The booking page has no «service» step: a business sells time of a master.
const flow = 'book'
const BACK = '../BookedUp-back'

test.skip(({ isMobile }) => !isMobile, 'client flow: phone only')

// FINDING (blocks): the page asks for the times of `maxDaysAhead` (31) days after
// today, which is 32 days counted with both ends, and the back refuses more than 31
// («to: More than 31 days after from», 400): every booking page shows «Не удалось
// загрузить». The spec asks for one day less to get past it and see the rest.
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

const freshPhone = () => `+7999${String(Date.now()).slice(-7)}`

async function pickTime(page: Page) {
  const times = page.getByRole('radiogroup', { name: 'Время' })
  await expect(times).toBeVisible()
  await times.getByRole('radio', { disabled: false }).first().click()
}

async function confirmPhone(
  page: Page,
  testInfo: Parameters<typeof shoot>[1],
  phone: string,
) {
  await page
    .getByRole('button', { name: 'Подтвердить телефон в Telegram' })
    .click()
  await expect(page.getByText('Ждём подтверждения…')).toBeVisible()
  // The code and the bot's link come with the answer of the start request.
  await expect(
    page.getByRole('link', { name: 'Открыть Telegram' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, 'confirm-phone-waiting')
  execFileSync('npm', ['run', '--silent', 'qa', '--', 'confirm', phone], {
    cwd: BACK,
  })
  await expect(page.getByText('Запись на номер')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Записаться' })).toBeVisible({
    timeout: 15_000,
  })
}

async function bookThrough(
  page: Page,
  testInfo: Parameters<typeof shoot>[1],
  slug: string,
) {
  await page.goto(`/book/${slug}`)
  await expect(
    page.getByRole('heading', { name: 'Когда и к кому' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, `${slug}-time`)

  await pickTime(page)
  await shoot(page, testInfo, flow, `${slug}-time-picked`)
  await page.getByRole('button', { name: 'Продолжить' }).click()

  await expect(page.getByRole('heading', { name: 'Ваши данные' })).toBeVisible()
  await shoot(page, testInfo, flow, `${slug}-contacts`)

  const phone = freshPhone()
  await confirmPhone(page, testInfo, phone)
  await page.getByLabel('Имя').fill('Клиент Проход')
  await shoot(page, testInfo, flow, `${slug}-contacts-confirmed`)
  await page.getByRole('button', { name: 'Записаться' }).click()

  await expect(page.getByRole('heading', { name: 'Вы записаны' })).toBeVisible()
  await shoot(page, testInfo, flow, `${slug}-done`)
}

test('an hours master: time, contacts, phone, done', async ({
  page,
}, testInfo) => {
  await bookThrough(page, testInfo, 'yoga-plus-qa')
})

test('a group class', async ({ page }, testInfo) => {
  await bookThrough(page, testInfo, 'fitness-b-qa')
})

test('the master list and «any master»', async ({ page }, testInfo) => {
  await page.goto('/book/yoga-plus-qa')
  await expect(
    page.getByRole('heading', { name: 'Когда и к кому' }),
  ).toBeVisible()
  await page.getByRole('combobox', { name: 'Мастер' }).click()
  await shoot(page, testInfo, flow, 'master-list', { fullPage: false })
})

// States the seed has no business for are made by changing what the back answers
// with (the page is real, only the answer is edited).
test('online booking off', async ({ page }, testInfo) => {
  await page.route('**/api/public/businesses/yoga-plus-qa', async (route) => {
    const response = await route.fetch()
    const body = await response.json()
    await route.fulfill({
      response,
      json: { ...body, clientSignIn: false },
    })
  })
  await page.goto('/book/yoga-plus-qa')
  await expect(page.getByText('Онлайн-запись недоступна')).toBeVisible()
  await shoot(page, testInfo, flow, 'online-booking-off')
})

test('a page that does not exist', async ({ page }, testInfo) => {
  await page.goto('/book/no-such-business')
  await expect(page.getByText('Такой страницы нет')).toBeVisible()
  await shoot(page, testInfo, flow, 'no-such-page')
})

test('no free time', async ({ page }, testInfo) => {
  await page.route('**/api/public/businesses/yoga-plus-qa/slots*', (route) =>
    route.fulfill({ json: [] }),
  )
  await page.goto('/book/yoga-plus-qa')
  await expect(page.getByRole('heading').first()).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'no-free-time')
})
