import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { signIn } from './ownerSession.ts'
import { shoot } from './shoot.ts'
import { trimSlotsWindow } from './trimSlotsWindow.ts'

// Flow 1, part 2: the QA owner sets up time off, a group with dates and a one-off
// session, then makes the first booking by hand in the calendar, opens it, moves it,
// changes its status and cancels it. Needs the back with the QA seed (owner.qa).
// Runs leave a vacation, a cancelled day, a session and a booking behind: names carry
// the run's stamp, nothing is deleted from the seed.
const flow = 'first-booking'

test.beforeEach(({ page }) => trimSlotsWindow(page))

// A day `ahead` days from today as the date picker names its cell:
// «понедельник, 21 декабря 2026» (the cell's accessible name starts with it).
function dayCell(page: Page, ahead: number) {
  const date = new Date(Date.now() + ahead * 24 * 3600_000)
  const text = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Moscow',
  }).format(date)
  return page.getByRole('button', {
    name: new RegExp(`^${text.replace(/ г\.$/, '')}`),
  })
}

// How many days ahead the next `weekday` (1 = Monday … 7 = Sunday) falls, from
// tomorrow on, counted in the QA businesses' time (Moscow, UTC+3).
function daysUntil(weekday: number) {
  const today = new Date(Date.now() + 3 * 3600_000).getUTCDay() || 7
  return ((weekday - today + 6) % 7) + 1
}

// The picker is a sheet on the phone and waits for «Применить»; on the desk it
// closes by itself.
async function applyPicker(page: Page) {
  const apply = page.getByRole('button', { name: 'Применить' })
  if (await apply.isVisible()) await apply.click()
}

// Clicks the day in the open picker, turning to the next month if it is not there.
async function pickDay(page: Page, ahead: number) {
  const cell = dayCell(page, ahead)
  if (!(await cell.isVisible()))
    await page.getByRole('button', { name: 'Следующий месяц' }).click()
  await cell.click()
}

// The groups and sessions that earlier runs of this spec left (the back refuses
// overlapping ones): their menus «Действия: Растяжка …» / «Мастер-класс …» are
// opened and «Удалить» confirmed, until none is left.
async function removeLeftovers(page: Page) {
  const menu = page.getByRole('button', {
    name: /^Действия: (Растяжка|Мастер-класс) /,
  })
  for (let left = await menu.count(); left > 0; left--) {
    await menu.first().click()
    await page.getByRole('button', { name: 'Удалить', exact: true }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Удалить', exact: true })
      .click()
    await expect(menu).toHaveCount(left - 1)
  }
}

// The vacations that earlier runs of this spec left («Море …»): the back lets
// them overlap, so they would only pile up in the list the shots show.
async function removeOldTimeOff(page: Page) {
  const rows = page.getByRole('listitem').filter({ hasText: 'Море ' })
  for (let left = await rows.count(); left > 0; left--) {
    await rows
      .first()
      .getByRole('button', { name: /^Удалить отпуск/ })
      .click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Удалить', exact: true })
      .click()
    await expect(rows).toHaveCount(left - 1)
  }
}

async function pickMaster(page: Page, name: string) {
  await page.getByLabel('Мастер', { exact: true }).click()
  await page.getByRole('option', { name }).click()
  await page.waitForLoadState('networkidle')
}

test('schedule: time off, a group with dates, a one-off session', async ({
  page,
}, testInfo) => {
  const stamp = `${Date.now()}`.slice(-6)
  await signIn(page, testInfo.project.name)

  await page.goto('/schedule')
  await expect(page.getByRole('heading', { name: 'График' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await expect(
    page.getByRole('button', { name: 'Добавить отпуск' }),
  ).toBeVisible()
  await removeOldTimeOff(page)
  await shoot(page, testInfo, flow, 'schedule-first-master')

  // Time off for the first master.
  await page.getByRole('button', { name: 'Добавить отпуск' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'time-off-dialog')
  await page.getByLabel(/^Дни отсутствия/).click()
  await pickDay(page, 20)
  await pickDay(page, 22)
  await shoot(page, testInfo, flow, 'time-off-picked')
  // On the phone the picker is a sheet that waits for «Применить».
  await applyPicker(page)
  await page.getByLabel('Заметка (необязательно)').fill(`Море ${stamp}`)
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText(`Море ${stamp}`)).toBeVisible()
  await shoot(page, testInfo, flow, 'time-off-saved')

  // The group master: the group's days and a cancelled day.
  await pickMaster(page, 'Пётр')
  await expect(
    page.getByRole('button', { name: 'Добавить группу' }),
  ).toBeVisible()
  await expect(page.getByText('Футбол дети')).toBeVisible()
  await removeLeftovers(page)
  await shoot(page, testInfo, flow, 'schedule-group-master')
  await page.getByRole('button', { name: 'Добавить группу' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'group-dialog')
  await page.getByLabel('Название').fill(`Растяжка ${stamp}`)
  await page.getByRole('button', { name: 'пн', exact: true }).click()
  await page.getByRole('button', { name: 'ср', exact: true }).click()
  // Between the seed's 08:00 yoga and 17:00 football; the hour changes with the run
  // (a rerun after a failed one meets the leftovers of the last).
  const hour = 9 + (Number(stamp) % 8)
  await page.getByLabel('Начало').fill(`${String(hour).padStart(2, '0')}:00`)
  await page.getByLabel('Конец').fill(`${String(hour).padStart(2, '0')}:45`)
  await page.getByLabel('Мест').fill('8')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText(`Растяжка ${stamp}`)).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'group-saved')

  // A one-off session.
  await page.getByRole('button', { name: 'Добавить разовое занятие' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'session-dialog')
  await page.getByLabel('Название').fill(`Мастер-класс ${stamp}`)
  await page.getByLabel('Дата').click()
  // A Tuesday: the group meets on Mondays and Wednesdays.
  await pickDay(page, daysUntil(2) + 7 * (1 + (Number(stamp) % 3)))
  await applyPicker(page)
  await page.getByLabel('Начало').fill(`${18 + (Number(stamp) % 5)}:00`)
  await page.getByLabel('Конец').fill(`${18 + (Number(stamp) % 5)}:45`)
  await page.getByLabel('Мест').fill('5')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText(`Мастер-класс ${stamp}`)).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'session-saved')

  // A cancelled day of the group: its menu, «Даты», «Отменить день».
  await page
    .getByRole('button', { name: `Действия: Растяжка ${stamp}` })
    .click()
  await page.getByRole('button', { name: 'Даты', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'group-dates')
  await page.getByRole('button', { name: 'Отменить день' }).click()
  await page.getByLabel('Какой день отменить').click()
  await pickDay(page, daysUntil(1))
  await applyPicker(page)
  await shoot(page, testInfo, flow, 'group-cancel-day')
  await page.getByRole('button', { name: 'Отменить занятие' }).click()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'group-dates-cancelled')
})

test('calendar: a new booking with a new client, open, move, status, cancel', async ({
  page,
}, testInfo) => {
  const stamp = `${Date.now()}`.slice(-6)
  await signIn(page, testInfo.project.name)

  await page.goto('/calendar')
  await expect(page.getByRole('heading', { name: 'Календарь' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  // The next weekday (Monday to Friday), counted in the QA businesses' time
  // (Moscow, UTC+3); the table is indexed by `getUTCDay()`, 0 = Sunday.
  const today = new Date(Date.now() + 3 * 3600_000).getUTCDay()
  const ahead = [1, 1, 1, 1, 1, 3, 2][today]!
  for (let i = 0; i < ahead; i++) {
    await page.getByRole('button', { name: 'Следующий день' }).click()
  }
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'calendar-day')

  await page.getByRole('button', { name: 'Новая запись' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'new-booking')
  await page.getByRole('button', { name: 'Новый клиент' }).click()
  await page.getByLabel('Телефон').fill(`+7999${stamp}0`)
  await page.getByLabel('Имя').fill(`Клиент ${stamp}`)
  await page.getByLabel('Время').click()
  await shoot(page, testInfo, flow, 'new-booking-times')
  await page.getByRole('option').first().click()
  await shoot(page, testInfo, flow, 'new-booking-filled')
  await page.getByRole('button', { name: 'Записать' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'calendar-with-booking')

  // Open it.
  await page
    .getByRole('button', { name: new RegExp(`Клиент ${stamp}`) })
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'booking-open')

  // Move it to another time.
  await page.getByRole('button', { name: 'Перенести' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Перенос записи' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, 'move')
  await page.getByLabel('Время').click()
  await page.getByRole('option').nth(2).click()
  await shoot(page, testInfo, flow, 'move-filled')
  await page.getByRole('button', { name: 'Перенести' }).last().click()
  await expect(
    page.getByRole('dialog', { name: 'Перенос записи' }),
  ).toHaveCount(0)
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'booking-moved')

  // The move closed the card: open it again for the status.
  await page
    .getByRole('button', { name: new RegExp(`Клиент ${stamp}`) })
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  // Status: confirmed, then cancelled (after the question).
  await page.getByRole('button', { name: 'Подтвердить' }).click()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'booking-confirmed')
  await page.getByRole('button', { name: 'Отменить запись' }).click()
  await expect(page.getByText('Отменить эту запись?')).toBeVisible()
  await shoot(page, testInfo, flow, 'cancel-question')
  await page.getByRole('button', { name: 'Отменить запись' }).last().click()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'booking-cancelled')
})
