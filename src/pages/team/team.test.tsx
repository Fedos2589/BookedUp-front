// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { hasUnsavedInput } from '@/pwa/unsavedInput'
import { account, billing, deferredAnswer, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const businessId = account.businesses[0].id
const api = (path: string) => `/api/businesses/${businessId}${path}`

const withRole = (role: string) => ({
  ...account,
  businesses: [{ ...account.businesses[0], role }],
})

const owner = {
  userId: account.user.id,
  name: 'Anna',
  email: 'anna@example.com',
  role: 'OWNER',
  staffId: null,
}
const admin = {
  userId: '00000000-0000-4000-8000-000000000011',
  name: 'Boris',
  email: 'boris@example.com',
  role: 'ADMIN',
  staffId: null,
}
const master = {
  userId: '00000000-0000-4000-8000-000000000012',
  name: 'Vera',
  email: 'vera@example.com',
  role: 'MASTER',
  staffId: '00000000-0000-4000-8000-000000000021',
}

// An admin signed in as Boris, the admin in the members list.
const asAdmin = () => ({
  ...withRole('ADMIN'),
  user: {
    id: admin.userId,
    email: admin.email,
    name: admin.name,
    locale: 'en',
  },
})

const staffOfVera = {
  id: master.staffId,
  name: 'Vera',
  userId: master.userId,
  archived: false,
}
const petr = {
  id: '00000000-0000-4000-8000-000000000022',
  name: 'Petr',
  userId: null,
  archived: false,
}
const gone = {
  id: '00000000-0000-4000-8000-000000000023',
  name: 'Gone',
  userId: null,
  archived: true,
}

const team = (me: typeof account = account) => ({
  'GET /api/me': [200, me] as [number, unknown],
  [`GET ${api('/members')}`]: [200, [owner, admin, master]] as [
    number,
    unknown,
  ],
  [`GET ${api('/invitations')}`]: [200, []] as [number, unknown],
  [`GET ${api('/staff')}`]: [200, [staffOfVera, petr, gone]] as [
    number,
    unknown,
  ],
})

test('the owner opens the team from the navigation and sees its members', async () => {
  fakeApi(team())
  const { router } = renderApp('/today')
  await screen.findByRole('heading', { name: /^Today, / })

  fireEvent.click(screen.getByRole('link', { name: 'Team' }))
  expect(await screen.findByRole('heading', { name: 'Team' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/team')

  const members = await screen.findByRole('list', { name: 'Team' })
  const rows = members.querySelectorAll(':scope > li')
  expect([...rows].map((row) => row.textContent)).toEqual([
    expect.stringMatching(/Anna.*Owner.*anna@example\.com/),
    expect.stringMatching(/Boris.*Admin.*boris@example\.com/),
    expect.stringMatching(/Petr.*Master.*No account/),
    expect.stringMatching(/Vera.*Master.*vera@example\.com/),
  ])
})

test('an admin sees the team too', async () => {
  fakeApi(team(asAdmin()))
  renderApp('/team')

  expect(await screen.findByRole('list', { name: 'Team' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Team' })).toBeTruthy()
})

test('a master has no team: no link, and the address lands on the dashboard', async () => {
  const calls = fakeApi(team(withRole('MASTER'))).calls
  const { router } = renderApp('/team')

  await screen.findByRole('heading', { name: /^Today, / })
  await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
  expect(screen.queryByRole('link', { name: 'Team' })).toBeNull()
  // The back would refuse it with 403: it is not even asked.
  expect(calls.map((call) => call.route)).not.toContain(
    `GET ${api('/members')}`,
  )
})

test('when the members fail to load, the team offers to try again', async () => {
  const fake = fakeApi({ ...team(), [`GET ${api('/members')}`]: [502] })
  renderApp('/team')

  const retry = await screen.findByRole('button', { name: 'Try again' })
  fake.set(`GET ${api('/members')}`, [200, [owner, admin, master]])
  fireEvent.click(retry)

  expect(await screen.findByRole('list', { name: 'Team' })).toBeTruthy()
})

const rowOf = (name: string) => {
  const members = screen.getByRole('list', { name: 'Team' })
  const row = [...members.querySelectorAll(':scope > li')].find((li) =>
    li.textContent?.includes(name),
  )
  if (!(row instanceof HTMLElement)) throw new Error(`no row for ${name}`)
  return row
}

// Fields keep an empty live region of their own: find the alert by its text.
const alertSaying = async (text: string) =>
  expect((await screen.findByText(text)).getAttribute('role')).toBe('alert')

// The «⋯» of a person's row, and a button of the menu it opens.
const menuOf = (person: string) =>
  within(rowOf(person)).getByRole('button', { name: `Actions for ${person}` })
const menuItem = async (person: string, name: string) => {
  fireEvent.click(menuOf(person))
  return screen.findByRole('button', { name })
}

// After a master is added the way on is named: a toast with a link to the hours.
const expectsHoursNext = async (staffId: string) => {
  expect(await screen.findByText('Done. Now turn on working days')).toBeTruthy()
  expect(
    screen
      .getByRole('link', { name: 'Turn on working days' })
      .getAttribute('href'),
  ).toBe(`/schedule?staffId=${staffId}`)
}

const buttonsIn = (row: HTMLElement) =>
  [...row.querySelectorAll('button')].map((button) => button.textContent)

test('the owner moves a member to the other role', async () => {
  const fake = fakeApi({
    ...team(),
    [`PATCH ${api(`/members/${admin.userId}`)}`]: [
      200,
      { ...admin, role: 'MASTER' },
    ],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  // Nobody moves or removes the owner; her own schedule she may add.
  expect(buttonsIn(rowOf('Anna'))).toEqual(['Take clients myself'])
  expect(buttonsIn(rowOf('Vera'))).toHaveLength(1)
  await menuItem('Vera', 'Make admin')
  expect(screen.getByRole('button', { name: 'Remove' })).toBeTruthy()
  fireEvent.keyDown(document.body, { key: 'Escape' })

  fake.set(`GET ${api('/members')}`, [
    200,
    [owner, { ...admin, role: 'MASTER' }, master],
  ])
  fireEvent.click(await menuItem('Boris', 'Make master'))

  await waitFor(() => expect(rowOf('Boris').textContent).toMatch(/Master/))
  expect(fake.calls).toContainEqual({
    route: `PATCH ${api(`/members/${admin.userId}`)}`,
    body: { role: 'MASTER' },
  })
})

test('an admin can remove a master, and touch nobody else', async () => {
  fakeApi(team(asAdmin()))
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  expect(buttonsIn(rowOf('Anna'))).toEqual([])
  // Their own schedule, yes; their own role, no.
  expect(buttonsIn(rowOf('Boris'))).toEqual(['Take clients myself'])
  // Admin → master only: there is no other role to move a master to.
  await menuItem('Vera', 'Remove')
  expect(screen.queryByRole('button', { name: 'Make admin' })).toBeNull()
})

test('removing asks first; cancelling sends nothing', async () => {
  const fake = fakeApi(team())
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(await menuItem('Vera', 'Remove'))
  const dialog = await screen.findByRole('alertdialog', {
    name: 'Remove Vera from the team?',
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))

  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(fake.calls.map((call) => call.route)).not.toContain(
    `DELETE ${api(`/members/${master.userId}`)}`,
  )
})

test('a removed member leaves the list', async () => {
  const fake = fakeApi({
    ...team(),
    [`DELETE ${api(`/members/${master.userId}`)}`]: [204],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(await menuItem('Vera', 'Remove'))
  const dialog = await screen.findByRole('alertdialog')
  fake.set(`GET ${api('/members')}`, [200, [owner, admin]])
  fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }))

  await waitFor(() => expect(screen.queryByText('Vera')).toBeNull())
  // The list reloads first, then the modal closes and plays its exit: on a
  // slow machine it is still mounted the moment Vera is gone.
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})

test('a member changed meanwhile: the list reloads and says so', async () => {
  const fake = fakeApi({
    ...team(),
    [`PATCH ${api(`/members/${admin.userId}`)}`]: [409],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fake.set(`GET ${api('/members')}`, [200, [owner, master]])
  fireEvent.click(await menuItem('Boris', 'Make master'))

  await alertSaying(
    'Someone changed the team meanwhile. Here it is as it is now.',
  )
  await waitFor(() => expect(screen.queryByText('Boris')).toBeNull())
})

const invitation = {
  id: '00000000-0000-4000-8000-000000000031',
  role: 'MASTER',
  note: 'Maria, Saturday groups',
  staffId: null,
  invitedBy: 'Anna',
  expiresAt: '2026-11-18T20:30:00.000Z',
  createdAt: '2026-11-11T20:30:00.000Z',
}

// «Add to the team» of the title row, then the choice «Invite».
const openInvite = async () => {
  await screen.findByRole('list', { name: 'Team' })
  fireEvent.click(screen.getByRole('button', { name: 'Add to the team' }))
  fireEvent.click(
    await screen.findByRole('button', { name: /^Invite a person/ }),
  )
  await screen.findByRole('dialog', { name: 'Invite to the team' })
}

// «Done» or the dialog's cross before the link left the page asks «Close?».
const closeUnseenLink = async (dialog: HTMLElement) => {
  await within(dialog).findByText(/won.t be shown again/)
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Close without the link' }),
  )
}

const withInvitations = (me = account, invitations = [invitation]) => ({
  ...team(me),
  [`GET ${api('/invitations')}`]: [200, invitations] as [number, unknown],
})

test('pending invitations show their role, note, inviter and deadline', async () => {
  fakeApi(withInvitations())
  renderApp('/team')

  await screen.findByRole('list', { name: 'Team' })
  // The deadline in the business's zone (Asia/Bangkok), not the browser's.
  expect(rowOf('Maria, Saturday groups').textContent).toMatch(
    /Master.*Invited.*Invited by Anna · Valid until Nov 19, 03:30/,
  )
})

test('the owner invites an admin and copies the link', async () => {
  const link = 'http://localhost:5173/invite/tok3n'
  const created = { ...invitation, role: 'ADMIN', note: 'Gleb' }
  const fake = fakeApi({
    ...withInvitations(account, []),
    [`POST ${api('/invitations')}`]: [201, { invitation: created, link }],
  })
  const writeText = vi.fn(async () => {})
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  renderApp('/team')

  await openInvite()
  const dialog = await screen.findByRole('dialog', {
    name: 'Invite to the team',
  })
  fireEvent.click(within(dialog).getByRole('radio', { name: 'Admin' }))
  fireEvent.change(within(dialog).getByLabelText('Who is it for (optional)'), {
    target: { value: '  Gleb ' },
  })
  fake.set(`GET ${api('/invitations')}`, [200, [created]])
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))

  const linkField = await within(dialog).findByLabelText('Invitation link')
  expect((linkField as HTMLInputElement).value).toBe(link)
  expect(fake.calls).toContainEqual({
    route: `POST ${api('/invitations')}`,
    body: { role: 'ADMIN', note: 'Gleb' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Copy link' }))
  expect(await within(dialog).findByText('Copied')).toBeTruthy()
  expect(writeText).toHaveBeenCalledWith(link)

  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(rowOf('Gleb').textContent).toMatch(/Gleb.*Admin/)

  // The next invitation starts from a clean form, not the last link.
  await openInvite()
  const next = await screen.findByRole('dialog')
  expect(within(next).queryByLabelText('Invitation link')).toBeNull()
  expect(
    (
      within(next).getByLabelText(
        'Who is it for (optional)',
      ) as HTMLInputElement
    ).value,
  ).toBe('')
})

test('without a clipboard, the link is there to copy by hand', async () => {
  const link = 'http://192.168.1.5:5173/invite/tok3n'
  fakeApi({
    ...withInvitations(account, []),
    [`POST ${api('/invitations')}`]: [201, { invitation, link }],
  })
  // Plain HTTP over the LAN: no navigator.clipboard at all.
  vi.stubGlobal('navigator', { ...navigator, clipboard: undefined })
  renderApp('/team')

  await openInvite()
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))
  fireEvent.click(
    await within(dialog).findByRole('button', { name: 'Copy link' }),
  )

  const failed = await within(dialog).findByText(
    'Couldn’t copy. Select the link and copy it.',
  )
  expect(failed.getAttribute('role')).toBe('alert')
  expect(within(dialog).getByLabelText('Invitation link')).toBeTruthy()
})

test('an admin invites masters only: no role to choose', async () => {
  const fake = fakeApi({
    ...withInvitations(asAdmin(), []),
    [`POST ${api('/invitations')}`]: [
      201,
      { invitation, link: 'http://localhost:5173/invite/x' },
    ],
  })
  renderApp('/team')

  await openInvite()
  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).queryByRole('radio')).toBeNull()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))

  await within(dialog).findByLabelText('Invitation link')
  expect(fake.calls).toContainEqual({
    route: `POST ${api('/invitations')}`,
    body: { role: 'MASTER' },
  })
})

test('a revoked invitation leaves the list', async () => {
  const fake = fakeApi({
    ...withInvitations(),
    [`DELETE ${api(`/invitations/${invitation.id}`)}`]: [204],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fake.set(`GET ${api('/invitations')}`, [200, []])
  fireEvent.click(
    within(rowOf('Maria, Saturday groups')).getByRole('button', {
      name: 'Revoke',
    }),
  )

  await waitFor(() =>
    expect(screen.queryByText('Maria, Saturday groups')).toBeNull(),
  )
})

test('an invitation accepted meanwhile: both lists reload and say so', async () => {
  const fake = fakeApi({
    ...withInvitations(),
    [`DELETE ${api(`/invitations/${invitation.id}`)}`]: [409],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  const maria = { ...master, userId: invitation.id, name: 'Maria' }
  fake.set(`GET ${api('/invitations')}`, [200, []])
  fake.set(`GET ${api('/members')}`, [200, [owner, admin, master, maria]])
  fireEvent.click(
    within(rowOf('Maria, Saturday groups')).getByRole('button', {
      name: 'Revoke',
    }),
  )

  await alertSaying(
    'Someone changed the team meanwhile. Here it is as it is now.',
  )
  expect(await screen.findByText('Maria')).toBeTruthy()
})

test('masters without an account: neither the linked nor the archived ones', async () => {
  fakeApi(team())
  renderApp('/team')

  await screen.findByRole('list', { name: 'Team' })
  expect(rowOf('Petr').textContent).toMatch(/No account/)
  // Vera's schedule is linked to her account, Gone's is archived: neither
  // is a row of the team.
  expect(screen.getAllByText('Vera')).toHaveLength(1)
  expect(() => rowOf('Gone')).toThrow()
  // The members list says who takes clients.
  expect(rowOf('Vera').textContent).toMatch(/Takes clients/)
  expect(rowOf('Boris').textContent).not.toMatch(/Takes clients/)
})

test('a master without an account is added by name', async () => {
  const ivan = {
    ...petr,
    id: '00000000-0000-4000-8000-000000000024',
    name: 'Ivan',
  }
  const fake = fakeApi({
    ...team(),
    [`POST ${api('/staff')}`]: [201, ivan],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(screen.getByRole('button', { name: 'Add to the team' }))
  fireEvent.click(
    await screen.findByRole('button', {
      name: /^Add a master without an account/,
    }),
  )
  const dialog = await screen.findByRole('dialog', {
    name: 'Master without an account',
  })
  const name = within(dialog).getByLabelText('Name')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add' }))
  expect(await within(dialog).findByText('Required')).toBeTruthy()

  fireEvent.change(name, { target: { value: ' Ivan ' } })
  fake.set(`GET ${api('/staff')}`, [200, [staffOfVera, petr, gone, ivan]])
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add' }))

  expect(await screen.findByText('Ivan')).toBeTruthy()
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await expectsHoursNext('00000000-0000-4000-8000-000000000024')
  expect(fake.calls.filter((call) => call.route.startsWith('POST'))).toEqual([
    { route: `POST ${api('/staff')}`, body: { name: 'Ivan' } },
  ])
})

test('inviting a master without an account links the invitation to their schedule', async () => {
  const fake = fakeApi({
    ...team(),
    [`POST ${api('/invitations')}`]: [
      201,
      {
        invitation: { ...invitation, staffId: petr.id },
        link: 'http://x/invite/t',
      },
    ],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(within(rowOf('Petr')).getByRole('button', { name: 'Invite' }))
  const dialog = await screen.findByRole('dialog', {
    name: 'Invite to the team',
  })
  expect(within(dialog).getByText('For Petr’s schedule')).toBeTruthy()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))

  await within(dialog).findByLabelText('Invitation link')
  expect(fake.calls).toContainEqual({
    route: `POST ${api('/invitations')}`,
    body: { role: 'MASTER', staffId: petr.id },
  })

  // The plain «Invite» afterwards is for no schedule.
  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
  await closeUnseenLink(dialog)
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await openInvite()
  expect(
    within(await screen.findByRole('dialog')).queryByText(/’s schedule/),
  ).toBeNull()
})

test('the owner without a schedule is offered to be a master too, with what it means', async () => {
  fakeApi(team())
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  expect(rowOf('Anna').textContent).toMatch(
    /Until you’re a master, clients can’t book with you/,
  )
  expect(rowOf('Boris').textContent).not.toMatch(/book with you/)
})

test('a member without a schedule gets one under their name', async () => {
  const fake = fakeApi({
    ...team(),
    [`POST ${api('/staff')}`]: [
      201,
      {
        id: '00000000-0000-4000-8000-000000000025',
        name: 'Boris',
        userId: admin.userId,
        archived: false,
      },
    ],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fake.set(`GET ${api('/members')}`, [
    200,
    [
      owner,
      { ...admin, staffId: '00000000-0000-4000-8000-000000000025' },
      master,
    ],
  ])
  fake.set(`GET ${api('/staff')}`, [
    200,
    [
      staffOfVera,
      petr,
      {
        id: '00000000-0000-4000-8000-000000000025',
        name: 'Boris',
        userId: admin.userId,
        archived: false,
      },
    ],
  ])
  fireEvent.click(
    within(rowOf('Boris')).getByRole('button', { name: 'Add a schedule' }),
  )

  await waitFor(() =>
    expect(rowOf('Boris').textContent).toMatch(/Takes clients/),
  )
  await expectsHoursNext('00000000-0000-4000-8000-000000000025')
  expect(fake.calls).toContainEqual({
    route: `POST ${api('/staff')}`,
    body: { name: 'Boris', userId: admin.userId },
  })
})

const staffLimit = {
  statusCode: 402,
  error: 'Payment Required',
  code: 'staffLimit',
  message: 'a message that is not shown',
}
// A business on Starter: one master.
const onStarter = {
  [`GET ${api('/billing')}`]: [
    200,
    {
      ...billing,
      state: 'active',
      staffLimit: 1,
      subscription: {
        plan: 'STARTER',
        interval: 'MONTH',
        status: 'ACTIVE',
        currentPeriodEndsAt: '2027-02-12T10:00:00.000Z',
        cancelAt: null,
      },
    },
  ] as [number, unknown],
}

test('a schedule refused for the plan’s limit says the limit from the billing state', async () => {
  fakeApi({
    ...team(),
    ...onStarter,
    [`POST ${api('/staff')}`]: [402, staffLimit],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(
    within(rowOf('Boris')).getByRole('button', { name: 'Add a schedule' }),
  )

  expect(await screen.findByText('On the Starter plan — 1 master')).toBeTruthy()
  expect(screen.queryByText('a message that is not shown')).toBeNull()
})

test('a master added by name refused for the limit says so in the dialog', async () => {
  fakeApi({
    ...team(),
    ...onStarter,
    [`POST ${api('/staff')}`]: [402, staffLimit],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(screen.getByRole('button', { name: 'Add to the team' }))
  fireEvent.click(
    await screen.findByRole('button', {
      name: /^Add a master without an account/,
    }),
  )
  const dialog = await screen.findByRole('dialog', {
    name: 'Master without an account',
  })
  fireEvent.change(within(dialog).getByLabelText('Name'), {
    target: { value: 'Ivan' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add' }))

  expect(
    await within(dialog).findByText('On the Starter plan — 1 master'),
  ).toBeTruthy()
})

// Review of #7, finding 1.
test('a link that arrives after the dialog closed is not shown next time', async () => {
  const later = deferredAnswer()
  const fake = fakeApi({
    ...team(),
    [`POST ${api('/invitations')}`]: later.answer,
  })
  renderApp('/team')

  await openInvite()
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))
  await waitFor(() =>
    expect(fake.calls.map((call) => call.route)).toContain(
      `POST ${api('/invitations')}`,
    ),
  )
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  later.send([201, { invitation, link: 'http://x/invite/stale' }])
  // The team reloads after it, as after any change.
  await waitFor(() =>
    expect(
      fake.calls.filter((call) => call.route === `GET ${api('/invitations')}`),
    ).toHaveLength(2),
  )
  fireEvent.click(within(rowOf('Petr')).getByRole('button', { name: 'Invite' }))
  const next = await screen.findByRole('dialog')
  expect(within(next).queryByLabelText('Invitation link')).toBeNull()
  expect(within(next).getByRole('button', { name: 'Create link' })).toBeTruthy()
})

// Review of #7, finding 2.
test('a removal that fails closes the dialog and says why', async () => {
  const fake = fakeApi({
    ...team(),
    [`DELETE ${api(`/members/${master.userId}`)}`]: [404],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(await menuItem('Vera', 'Remove'))
  const dialog = await screen.findByRole('alertdialog')
  fake.set(`GET ${api('/members')}`, [200, [owner, admin]])
  fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }))

  await alertSaying(
    'Someone changed the team meanwhile. Here it is as it is now.',
  )
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})

// Review of #7, finding 3: the link exists nowhere else.
test('a link on screen holds back an app update, like typed input', async () => {
  fakeApi({
    ...team(),
    [`POST ${api('/invitations')}`]: [
      201,
      { invitation, link: 'http://x/invite/t' },
    ],
  })
  renderApp('/team')

  await openInvite()
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))
  await within(dialog).findByLabelText('Invitation link')
  expect(hasUnsavedInput()).toBe(true)

  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
  await closeUnseenLink(dialog)
  await waitFor(() => expect(hasUnsavedInput()).toBe(false))
})

// Review of #7, finding 4: one request at a time keeps its spinner and error.
test('while a member is being changed, the other changes wait', async () => {
  const later = deferredAnswer()
  fakeApi({
    ...team(),
    [`PATCH ${api(`/members/${admin.userId}`)}`]: later.answer,
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(await menuItem('Boris', 'Make master'))
  const others = [
    menuOf('Vera'),
    within(rowOf('Anna')).getByRole('button', { name: 'Take clients myself' }),
  ]
  await waitFor(() =>
    others.forEach((button) =>
      expect(button.hasAttribute('disabled')).toBe(true),
    ),
  )

  later.send([200, { ...admin, role: 'MASTER' }])
  await waitFor(() =>
    others.forEach((button) =>
      expect(button.hasAttribute('disabled')).toBe(false),
    ),
  )
})

test('while an invitation is being revoked, the other changes wait', async () => {
  const later = deferredAnswer()
  fakeApi({
    ...withInvitations(),
    [`DELETE ${api(`/invitations/${invitation.id}`)}`]: later.answer,
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(
    within(rowOf('Maria, Saturday groups')).getByRole('button', {
      name: 'Revoke',
    }),
  )
  const others = [menuOf('Vera'), menuOf('Boris')]
  await waitFor(() =>
    others.forEach((button) =>
      expect(button.hasAttribute('disabled')).toBe(true),
    ),
  )

  later.send([204])
  await waitFor(() =>
    others.forEach((button) =>
      expect(button.hasAttribute('disabled')).toBe(false),
    ),
  )
})

test('a reload that fails keeps the list and offers to try again', async () => {
  const fake = fakeApi({
    ...team(),
    [`PATCH ${api(`/members/${admin.userId}`)}`]: [
      200,
      { ...admin, role: 'MASTER' },
    ],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fake.set(`GET ${api('/invitations')}`, [502])
  fireEvent.click(await menuItem('Boris', 'Make master'))

  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy()
  expect(rowOf('Vera')).toBeTruthy()
})

// Review of #7, finding 10: the schedule comes from the staff list on the page.
test('an invitation to a schedule names it', async () => {
  fakeApi({
    ...team(),
    [`GET ${api('/invitations')}`]: [
      200,
      [{ ...invitation, note: null, staffId: petr.id }],
    ],
  })
  renderApp('/team')

  const list = await screen.findByRole('list', { name: 'Team' })
  await waitFor(() => expect(list.textContent).toMatch(/For Petr’s schedule/))
})

test('the invite link is closed only after a copy, a share, or a yes to «Close?»', async () => {
  const link = 'http://localhost:5173/invite/tok3n'
  fakeApi({
    ...withInvitations(account, []),
    [`POST ${api('/invitations')}`]: [201, { invitation, link }],
  })
  vi.stubGlobal('navigator', { ...navigator, clipboard: undefined })
  renderApp('/team')

  await openInvite()
  const dialog = await screen.findByRole('dialog', {
    name: 'Invite to the team',
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))
  await within(dialog).findByLabelText('Invitation link')
  // No Web Share API here: only the copy.
  expect(within(dialog).queryByRole('button', { name: 'Send' })).toBeNull()

  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
  expect(await within(dialog).findByText(/won.t be shown again/)).toBeTruthy()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Show the link' }))
  expect(await within(dialog).findByLabelText('Invitation link')).toBeTruthy()
})

test('the invite link can be shared where the phone can, and then Done closes at once', async () => {
  const link = 'http://localhost:5173/invite/tok3n'
  fakeApi({
    ...withInvitations(account, []),
    [`POST ${api('/invitations')}`]: [201, { invitation, link }],
  })
  const share = vi.fn(async () => {})
  vi.stubGlobal('navigator', { ...navigator, share })
  renderApp('/team')

  await openInvite()
  const dialog = await screen.findByRole('dialog', {
    name: 'Invite to the team',
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))
  fireEvent.click(await within(dialog).findByRole('button', { name: 'Send' }))
  await waitFor(() => expect(share).toHaveBeenCalledWith({ url: link }))

  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

test('the choices of «Add to the team» say what each one needs', async () => {
  fakeApi(team())
  renderApp('/team')

  await screen.findByRole('list', { name: 'Team' })
  fireEvent.click(screen.getByRole('button', { name: 'Add to the team' }))
  expect(
    await screen.findByText('They need an account of their own'),
  ).toBeTruthy()
  expect(screen.getByText('You book clients to them yourself')).toBeTruthy()
})

test('each role of an invitation says what it can do, and a lost link says what to do', async () => {
  fakeApi(withInvitations())
  renderApp('/team')

  expect(await screen.findByText(/Lost the link\? Revoke it/)).toBeTruthy()
  await openInvite()
  const dialog = await screen.findByRole('dialog', {
    name: 'Invite to the team',
  })
  expect(within(dialog).getByText(/All bookings, the settings/)).toBeTruthy()
  expect(
    within(dialog).getByText('Their own bookings and their own schedule'),
  ).toBeTruthy()
})

test('the cross of the dialog does not drop an unseen link either', async () => {
  const link = 'http://localhost:5173/invite/tok3n'
  fakeApi({
    ...withInvitations(account, []),
    [`POST ${api('/invitations')}`]: [201, { invitation, link }],
  })
  renderApp('/team')

  await openInvite()
  const dialog = await screen.findByRole('dialog', {
    name: 'Invite to the team',
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create link' }))
  await within(dialog).findByLabelText('Invitation link')

  fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
  expect(await within(dialog).findByText(/won.t be shown again/)).toBeTruthy()
  // Asked once: the same cross now closes.
  fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

const patchStaff = (id: string) => `PATCH ${api(`/staff/${id}`)}`
const stopTaking = 'Stop taking clients'

test('a master without an account is archived after a confirmation', async () => {
  const fake = fakeApi({
    ...team(),
    [patchStaff(petr.id)]: [200, { ...petr, archived: true }],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(await menuItem('Petr', 'Archive'))
  const dialog = await screen.findByRole('alertdialog', {
    name: 'Archive Petr?',
  })
  expect(dialog.textContent).toContain('Bookings already made stay')
  fake.set(`GET ${api('/staff')}`, [
    200,
    [staffOfVera, { ...petr, archived: true }],
  ])
  fireEvent.click(within(dialog).getByRole('button', { name: 'Archive' }))

  await waitFor(() => expect(() => rowOf('Petr')).toThrow())
  expect(fake.calls).toContainEqual({
    route: patchStaff(petr.id),
    body: { archived: true },
  })
})

test('a member stops taking clients and stays in the team', async () => {
  const fake = fakeApi({
    ...team(),
    [patchStaff(staffOfVera.id)]: [200, { ...staffOfVera, archived: true }],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })
  expect(rowOf('Vera').textContent).toContain('Takes clients')

  fireEvent.click(await menuItem('Vera', stopTaking))
  const dialog = await screen.findByRole('alertdialog', {
    name: 'Vera: stop taking clients?',
  })
  expect(dialog.textContent).toContain('can still sign in')
  fake.set(`GET ${api('/staff')}`, [
    200,
    [{ ...staffOfVera, archived: true }, petr],
  ])
  fireEvent.click(within(dialog).getByRole('button', { name: stopTaking }))

  await waitFor(() =>
    expect(rowOf('Vera').textContent).not.toContain('Takes clients'),
  )
  fireEvent.click(menuOf('Vera'))
  expect(await screen.findByRole('button', { name: 'Remove' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: stopTaking })).toBeNull()
})

test('the owner who takes clients has a menu to stop', async () => {
  const staffId = '00000000-0000-4000-8000-000000000024'
  fakeApi({
    ...team(),
    [`GET ${api('/members')}`]: [200, [{ ...owner, staffId }, admin]],
    [`GET ${api('/staff')}`]: [
      200,
      [{ id: staffId, name: 'Anna', userId: owner.userId, archived: false }],
    ],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  expect(await menuItem('Anna', stopTaking)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
})

test('an admin cannot archive the owner', async () => {
  const staffId = '00000000-0000-4000-8000-000000000024'
  fakeApi({
    ...team(asAdmin()),
    [`GET ${api('/members')}`]: [200, [{ ...owner, staffId }, admin]],
    [`GET ${api('/staff')}`]: [
      200,
      [{ id: staffId, name: 'Anna', userId: owner.userId, archived: false }],
    ],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  expect(buttonsIn(rowOf('Anna'))).toEqual([])
})

test('an archive that fails closes the dialog and says why', async () => {
  fakeApi({ ...team(), [patchStaff(petr.id)]: [404] })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(await menuItem('Petr', 'Archive'))
  const dialog = await screen.findByRole('alertdialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Archive' }))

  await alertSaying(
    'Someone changed the team meanwhile. Here it is as it is now.',
  )
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})

const archive = () => screen.getByRole('list', { name: 'Archive' })
const restoreIn = (name: string) => {
  const row = [...archive().querySelectorAll(':scope > li')].find((li) =>
    li.textContent?.includes(name),
  )
  if (!(row instanceof HTMLElement)) throw new Error(`no ${name} in archive`)
  return within(row).getByRole('button', { name: 'Restore' })
}

test('the archive lists archived masters; restoring one brings them back', async () => {
  const fake = fakeApi({
    ...team(),
    [patchStaff(gone.id)]: [200, { ...gone, archived: false }],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })
  expect(screen.getByRole('heading', { name: 'Archive' })).toBeTruthy()

  fake.set(`GET ${api('/staff')}`, [
    200,
    [staffOfVera, petr, { ...gone, archived: false }],
  ])
  fireEvent.click(restoreIn('Gone'))

  await waitFor(() => expect(rowOf('Gone').textContent).toContain('No account'))
  expect(screen.queryByRole('heading', { name: 'Archive' })).toBeNull()
  expect(fake.calls).toContainEqual({
    route: patchStaff(gone.id),
    body: { archived: false },
  })
})

test('no archived masters, no archive', async () => {
  fakeApi({ ...team(), [`GET ${api('/staff')}`]: [200, [staffOfVera, petr]] })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  expect(screen.queryByRole('heading', { name: 'Archive' })).toBeNull()
})

test('a member’s archived schedule comes back, not a second one', async () => {
  const archived = { ...staffOfVera, archived: true }
  const fake = fakeApi({
    ...team(),
    [`GET ${api('/staff')}`]: [200, [archived, petr]],
    [patchStaff(staffOfVera.id)]: [200, staffOfVera],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })
  expect(
    within(rowOf('Vera')).queryByRole('button', { name: 'Add a schedule' }),
  ).toBeNull()

  fake.set(`GET ${api('/staff')}`, [200, [staffOfVera, petr]])
  fireEvent.click(restoreIn('Vera'))

  await waitFor(() =>
    expect(rowOf('Vera').textContent).toContain('Takes clients'),
  )
  expect(fake.calls.map((call) => call.route)).not.toContain(
    `POST ${api('/staff')}`,
  )
})

test('an admin cannot restore the owner’s schedule', async () => {
  const staffId = '00000000-0000-4000-8000-000000000024'
  fakeApi({
    ...team(asAdmin()),
    [`GET ${api('/members')}`]: [200, [{ ...owner, staffId }, admin]],
    [`GET ${api('/staff')}`]: [
      200,
      [{ id: staffId, name: 'Anna', userId: owner.userId, archived: true }],
    ],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Archive' })

  expect(buttonsIn(archive())).toEqual([])
})

test('a restore refused for the plan’s limit says so', async () => {
  fakeApi({
    ...team(),
    ...onStarter,
    [patchStaff(gone.id)]: [402, staffLimit],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })

  fireEvent.click(restoreIn('Gone'))

  await alertSaying('On the Starter plan — 1 master')
  expect(screen.queryByText('a message that is not shown')).toBeNull()
})

test('a refusal to restore is gone once something else is changed', async () => {
  fakeApi({
    ...team(),
    ...onStarter,
    [patchStaff(gone.id)]: [402, staffLimit],
    [patchStaff(petr.id)]: [200, { ...petr, archived: true }],
  })
  renderApp('/team')
  await screen.findByRole('list', { name: 'Team' })
  fireEvent.click(restoreIn('Gone'))
  await alertSaying('On the Starter plan — 1 master')

  fireEvent.click(await menuItem('Petr', 'Archive'))
  const dialog = await screen.findByRole('alertdialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Archive' }))

  await waitFor(() =>
    expect(screen.queryByText('On the Starter plan — 1 master')).toBeNull(),
  )
})
