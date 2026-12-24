import { expect, type Page, test } from '@playwright/test'

import { json, mockMe, type Role } from './support.ts'

test.use({ locale: 'en-US', viewport: { width: 1280, height: 800 } })

// Three masters; the one the signed-in user (id '1') works as is Vera.
const staff = [
  ['Vera', '1'],
  ['Boris', null],
  ['Galina', null],
].map(([name, userId], i) => ({
  id: `00000000-0000-4000-8000-00000000002${i + 1}`,
  name,
  userId,
  archived: false,
  scheduleMode: 'HOURS',
}))

// The cabinet as `role`, with the lists its pages ask for empty or small.
async function openCabinetAs(page: Page, role: Role, path = '/today') {
  await mockMe(page, role)
  await page.route('**/api/businesses/*/staff', (route) =>
    route.fulfill(json(staff)),
  )
  for (const list of ['members', 'invitations', 'appointments?*', 'slots?*']) {
    await page.route(`**/api/businesses/*/${list}`, (route) =>
      route.fulfill(json([])),
    )
  }
  await page.goto(path)
}

const link = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true })

test('a master’s navigation has no Settings and no Team', async ({ page }) => {
  await openCabinetAs(page, 'MASTER')

  await expect(link(page, 'Calendar')).toBeVisible()
  await expect(link(page, 'Settings')).toHaveCount(0)
  await expect(link(page, 'Team')).toHaveCount(0)
})

for (const path of ['/settings', '/team']) {
  test(`a master who types ${path} lands on the dashboard`, async ({
    page,
  }) => {
    await openCabinetAs(page, 'MASTER', path)

    await expect(page).toHaveURL('/today')
    await expect(link(page, 'Calendar')).toBeVisible()
  })
}

test('a master’s calendar is their own column, not one per master', async ({
  page,
}) => {
  await openCabinetAs(page, 'MASTER', '/calendar')

  await expect(page.getByText('Vera')).toBeVisible()
  await expect(page.getByText('Boris')).toHaveCount(0)
  await expect(page.getByText('Galina')).toHaveCount(0)
})

test('an owner’s calendar has a column per master', async ({ page }) => {
  await openCabinetAs(page, 'OWNER', '/calendar')

  for (const name of ['Vera', 'Boris', 'Galina'])
    await expect(page.getByText(name).first()).toBeVisible()
})

// The roles the invitation dialog offers, from «Add to the team».
async function rolesOfferedByInvite(page: Page) {
  await page.getByRole('button', { name: 'Add to the team' }).click()
  await page.getByRole('button', { name: /^Invite a person/ }).click()
  await expect(
    page.getByRole('dialog', { name: 'Invite to the team' }),
  ).toBeVisible()
  return page.getByRole('radio')
}

test('an admin sees Settings and Team, and can invite masters only', async ({
  page,
}) => {
  await openCabinetAs(page, 'ADMIN')
  await expect(link(page, 'Settings')).toBeVisible()
  await link(page, 'Team').click()

  // One role to give: the dialog doesn't ask which, and offers no Admin.
  const radios = await rolesOfferedByInvite(page)
  await expect(radios).toHaveCount(0)
  await expect(page.getByText('Role', { exact: true })).toHaveCount(0)
})

test('an owner sees every entry and invites admins and masters', async ({
  page,
}) => {
  await openCabinetAs(page, 'OWNER')
  await expect(link(page, 'Settings')).toBeVisible()
  await link(page, 'Team').click()

  const radios = await rolesOfferedByInvite(page)
  await expect(radios).toHaveCount(2)
  await expect(page.getByRole('radio', { name: 'Admin' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Master' })).toBeVisible()
})
