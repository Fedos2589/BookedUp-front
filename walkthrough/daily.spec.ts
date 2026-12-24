import { expect, test } from '@playwright/test'
import { signIn } from './ownerSession.ts'
import { shoot } from './shoot.ts'

// Flow 3 + the rest of flow 5: daily work. The QA owner: today, the calendar of
// another day and another master, clients (search by name and by phone, a card, an
// edit), notifications. Then a master (made and invited in the same run, phone only):
// the same pages as that role sees them. Needs the back with the QA seed (owner.qa:
// clients Ира +79990000001 and Анна +79990000002).
// Nothing is subscribed on /notifications: the spec only looks.
const flow = 'daily'

test('daily: today, calendar, clients, notifications', async ({
  page,
}, testInfo) => {
  const stamp = `${Date.now()}`.slice(-6)
  await signIn(page, testInfo.project.name)

  await page.goto('/today')
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'today')

  // Another day and another master in the calendar, and the week.
  await page.goto('/calendar')
  await expect(page.getByRole('heading', { name: 'Календарь' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Следующий день' }).click()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'calendar-next-day')
  // The desk shows every master's column; only the phone picks one.
  if (testInfo.project.name === 'phone') {
    await page.getByLabel('Мастер', { exact: true }).click()
    await shoot(page, testInfo, flow, 'calendar-masters')
    await page.getByRole('option', { name: 'Катя' }).click()
    await page.waitForLoadState('networkidle')
    await shoot(page, testInfo, flow, 'calendar-other-master')
  }
  await page.getByRole('tab', { name: 'Неделя' }).click()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'calendar-week')

  // Clients: the list, a part of a name, a phone, nobody.
  await page.goto('/clients')
  await expect(page.getByRole('heading', { name: 'Клиенты' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'clients')
  const search = page.getByLabel('Поиск клиентов')
  await search.fill('Ир')
  await expect(page.getByText('Ира').first()).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'clients-search-name')
  await search.fill('9990000002')
  await expect(page.getByText('Анна').first()).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'clients-search-phone')
  await search.fill('zzzz')
  await expect(page.getByText('Никого не нашли')).toBeVisible()
  await shoot(page, testInfo, flow, 'clients-nobody')

  // A client's card, history, edit.
  await search.fill('Ира')
  await page.getByText('Ира').first().click()
  await expect(page.getByRole('heading', { name: 'История' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'client-card')
  await page.getByRole('button', { name: 'Редактировать' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'client-edit')
  await page.getByLabel('Заметка').fill(`Заметка ${stamp}`)
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'client-edited')

  // Notifications: only looked at.
  await page.goto('/notifications')
  await expect(page.getByRole('heading', { name: 'Уведомления' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'notifications')
})

test('daily as a master: the pages of that role', async ({
  page,
  browser,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phone only')
  const stamp = `${Date.now()}`.slice(-6)
  await signIn(page, testInfo.project.name)

  // A master without a login, then an invitation for their schedule.
  await page.goto('/team')
  await expect(page.getByRole('heading', { name: 'Команда' })).toBeVisible()
  await page.getByRole('button', { name: 'Добавить в команду' }).click()
  await page.getByRole('button', { name: /Добавить мастера без входа/ }).click()
  await page.getByLabel('Имя').fill(`Мастер ${stamp}`)
  await page.getByRole('button', { name: 'Добавить' }).click()
  await expect(page.getByText(`Мастер ${stamp}`)).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page
    .getByRole('listitem')
    .filter({ hasText: `Мастер ${stamp}` })
    .getByRole('button', { name: 'Пригласить' })
    .click()
  await page.getByRole('button', { name: 'Создать ссылку' }).click()
  const url = await page.getByLabel('Ссылка-приглашение').inputValue()

  const guest = await browser.newContext(testInfo.project.use)
  const master = await guest.newPage()
  await master.goto(new URL(url).pathname)
  await master.getByLabel('Ваше имя').fill(`Мастер ${stamp}`)
  await master.getByLabel('Email').fill(`master+${stamp}@example.com`)
  await master.getByLabel('Пароль', { exact: true }).fill('long enough pass')
  await master
    .getByRole('button', { name: 'Создать аккаунт и вступить' })
    .click()
  await expect(master).toHaveURL('/today')
  await master.waitForLoadState('networkidle')
  await shoot(master, testInfo, flow, 'master-today')

  for (const [path, name] of [
    ['/calendar', 'master-calendar'],
    ['/schedule', 'master-schedule'],
    ['/clients', 'master-clients'],
    ['/notifications', 'master-notifications'],
    ['/team', 'master-team-forbidden'],
  ] as const) {
    await master.goto(path)
    await master.waitForLoadState('networkidle')
    await shoot(master, testInfo, flow, name)
  }
  await guest.close()
})
