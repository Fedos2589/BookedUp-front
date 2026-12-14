import { expect, test } from '@playwright/test'
import { signIn } from './ownerSession.ts'
import { shoot } from './shoot.ts'

// Flow 2: the QA owner invites an admin and adds a master without a login, copies the
// invite link; a guest (a new browser context) opens it, signs up to join and lands
// in the cabinet; the same link opened again is gone. Needs the back with the QA seed.
// The back lets 10 sign-ups an hour from one address: a run spends one (phone only).
// The desk run only does the owner's part and revokes its invitation, so that the
// team does not fill up with unused links.
const flow = 'team'

test('team: invite an admin, add a master, accept the invitation', async ({
  page,
  browser,
}, testInfo) => {
  const phone = testInfo.project.name === 'phone'
  const stamp = `${Date.now()}`.slice(-6)
  await signIn(page, testInfo.project.name)

  await page.goto('/team')
  await expect(page.getByRole('heading', { name: 'Команда' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'team')

  // A master with no login.
  await page.getByRole('button', { name: 'Добавить в команду' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shoot(page, testInfo, flow, 'add-choice')
  await page.getByRole('button', { name: /Добавить мастера без входа/ }).click()
  await expect(
    page.getByRole('dialog', { name: 'Мастер без входа' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, 'add-master')
  await page.getByLabel('Имя').fill(`Мастер ${stamp}`)
  await page.getByRole('button', { name: 'Добавить' }).click()
  await expect(page.getByText(`Мастер ${stamp}`)).toBeVisible()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'team-with-master')

  // An invitation of an admin.
  await page.getByRole('button', { name: 'Добавить в команду' }).click()
  await page.getByRole('button', { name: /Пригласить по ссылке/ }).click()
  await expect(
    page.getByRole('dialog', { name: 'Пригласить в команду' }),
  ).toBeVisible()
  await shoot(page, testInfo, flow, 'invite-form')
  await page
    .getByRole('radiogroup', { name: 'Роль' })
    .getByText('Админ')
    .click()
  await page.getByLabel('Для кого (необязательно)').fill(`Админ ${stamp}`)
  await shoot(page, testInfo, flow, 'invite-form-filled')
  await page.getByRole('button', { name: 'Создать ссылку' }).click()
  const link = page.getByLabel('Ссылка-приглашение')
  await expect(link).toBeVisible()
  await shoot(page, testInfo, flow, 'invite-link')
  const url = await link.inputValue()
  await page.getByRole('button', { name: 'Копировать ссылку' }).click()
  await shoot(page, testInfo, flow, 'invite-link-copied')
  await page.getByRole('button', { name: 'Готово' }).click()
  await page.waitForLoadState('networkidle')
  await shoot(page, testInfo, flow, 'team-with-invitation')

  if (!phone) {
    await page.getByRole('button', { name: 'Отозвать' }).first().click()
    await page.waitForLoadState('networkidle')
    await shoot(page, testInfo, flow, 'invitation-revoked')
    return
  }

  // The invitee: a guest in a context of their own.
  const guest = await browser.newContext(testInfo.project.use)
  const invitee = await guest.newPage()
  await invitee.goto(new URL(url).pathname)
  await invitee.waitForLoadState('networkidle')
  await shoot(invitee, testInfo, flow, 'invite-page')
  await invitee
    .getByRole('button', { name: 'Создать аккаунт и вступить' })
    .first()
    .click()
  await shoot(invitee, testInfo, flow, 'invite-sign-up')
  await invitee.getByLabel('Ваше имя').fill(`Админ ${stamp}`)
  await invitee.getByLabel('Email').fill(`admin+${stamp}@example.com`)
  await invitee.getByLabel('Пароль', { exact: true }).fill('long enough pass')
  await shoot(invitee, testInfo, flow, 'invite-sign-up-filled')
  await invitee
    .getByRole('button', { name: 'Создать аккаунт и вступить' })
    .last()
    .click()
  await expect(invitee).toHaveURL('/')
  await invitee.waitForLoadState('networkidle')
  await shoot(invitee, testInfo, flow, 'invitee-cabinet')

  // The same link again, and a made-up one.
  await invitee.goto(new URL(url).pathname)
  await invitee.waitForLoadState('networkidle')
  await shoot(invitee, testInfo, flow, 'invite-used')
  await invitee.goto('/invite/not-a-real-token')
  await invitee.waitForLoadState('networkidle')
  await shoot(invitee, testInfo, flow, 'invite-made-up')
  await guest.close()
})
