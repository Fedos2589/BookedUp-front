import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { shoot } from './shoot.ts'

// Flow 4, part 2: a client moves and cancels a booking. Phone only.
// Needs the back with the QA seed. A booking is made first (the few lines of
// book.spec.ts are copied on purpose, no shared helper): the phone is confirmed with
// `npm run qa -- confirm`, what the Telegram bot does, a phone of its own per run.
const flow = 'manage'
const slug = 'yoga-plus-qa'

test.skip(({ isMobile }) => !isMobile, 'client flow: phone only')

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

test('book, open the link, move, cancel', async ({ page }, testInfo) => {
  const phone = `+7999${String(Date.now()).slice(-7)}`

  await page.goto(`/book/${slug}`)
  const times = page.getByRole('radiogroup', { name: 'Время' })
  await times.getByRole('radio', { disabled: false }).first().click()
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await page
    .getByRole('button', { name: 'Подтвердить телефон в Telegram' })
    .click()
  await expect(
    page.getByRole('link', { name: 'Открыть Telegram' }),
  ).toBeVisible()
  execFileSync('npm', ['run', '--silent', 'qa', '--', 'confirm', phone], {
    cwd: '../BookedUp-back',
  })
  await page.getByLabel('Имя').fill('Клиент Проход')
  await page.getByRole('button', { name: 'Записаться' }).click({
    timeout: 15_000,
  })
  await expect(page.getByRole('heading', { name: 'Вы записаны' })).toBeVisible()

  // From the done screen: the card is the link to the booking.
  await page.getByRole('link', { name: /Открыть запись/ }).click()
  await expect(page.getByRole('heading', { name: 'Ваша запись' })).toBeVisible()
  await shoot(page, testInfo, flow, 'manage-link')
  const manageUrl = page.url()

  await page.getByRole('button', { name: 'Изменить время' }).click()
  await expect(page.getByRole('radiogroup', { name: 'Время' })).toBeVisible()
  await shoot(page, testInfo, flow, 'move-times')
  await page
    .getByRole('radiogroup', { name: 'Время' })
    .getByRole('radio', { disabled: false })
    .last()
    .click()
  await shoot(page, testInfo, flow, 'move-picked')
  await page.getByRole('button', { name: 'Перенести', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Изменить время' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, 'moved')

  // Signed in as the client: the booking is in the list of the booking page.
  await page.goto(`/book/${slug}`)
  const mine = page.getByRole('region', { name: 'Мои записи' })
  await expect(mine).toBeVisible()
  await shoot(page, testInfo, flow, 'my-bookings-list')
  await mine.getByRole('link').first().click()
  await expect(page.getByRole('heading', { name: 'Ваша запись' })).toBeVisible()
  await shoot(page, testInfo, flow, 'my-booking')

  await page.getByRole('button', { name: 'Отменить запись' }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'cancel-asks')
  await page.getByRole('button', { name: 'Да, отменить' }).click()
  await expect(page.getByText('Отменена')).toBeVisible()
  await shoot(page, testInfo, flow, 'cancelled')

  // The private link of the cancelled booking.
  await page.goto(manageUrl)
  await expect(page.getByText('Отменена')).toBeVisible()
  await shoot(page, testInfo, flow, 'manage-link-cancelled')
})

test('links that lead nowhere', async ({ page }, testInfo) => {
  await page.goto(`/book/${slug}/manage/${'A'.repeat(43)}`)
  await expect(page.getByText('Эта ссылка не работает')).toBeVisible()
  await shoot(page, testInfo, flow, 'manage-link-unknown')

  await page.goto(`/book/${slug}/manage/not-a-token`)
  await expect(page.getByText('Эта ссылка не работает')).toBeVisible()
  await shoot(page, testInfo, flow, 'manage-link-malformed')

  // A guest at «my booking»: the phone is asked for first.
  await page.goto(`/book/${slug}/my/00000000-0000-0000-0000-000000000000`)
  await expect(
    page.getByRole('heading', { name: 'Подтвердите телефон' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, 'my-booking-guest')
})
