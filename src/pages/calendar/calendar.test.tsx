// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { addDays, dateIn } from '@/dates'
import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

// The kit reads the screen width; a test says whether this is a phone.
const screenIs = vi.hoisted(() => ({ phone: false }))
vi.mock('ted-ui/hooks/useBreakpoints', () => ({
  default: () => ({
    isMobile: screenIs.phone,
    isDesktop: !screenIs.phone,
  }),
}))

afterEach(() => {
  screenIs.phone = false
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const businessId = account.businesses[0].id
const staff = [
  {
    id: '00000000-0000-4000-8000-000000000021',
    name: 'Vera',
    userId: null,
    archived: false,
    scheduleMode: 'HOURS',
  },
]

test('without a master there is nothing to show, and the page says why', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, []],
  })
  renderApp('/calendar')
  expect(
    await screen.findByText(
      'There are no masters to show yet. Add one on the Team page.',
    ),
  ).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Today' })).toBeNull()
})

test('the navigation opens the calendar and the arrows move its date', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T12:00:00Z'))
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
  })
  const { router } = renderApp('/today')
  fireEvent.click(await screen.findByRole('link', { name: 'Calendar' }))

  expect(await screen.findByRole('heading', { name: 'Calendar' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/calendar')

  const dateNow = () => (router.state.location.search as { date?: string }).date
  const today = dateIn(new Date(), account.businesses[0].timeZone)!

  fireEvent.click(await screen.findByRole('tab', { name: 'Week' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Next week' }))
  await waitFor(() => expect(dateNow()).toBe(addDays(today, 7)))
  expect((router.state.location.search as { view?: string }).view).toBe('week')

  fireEvent.click(await screen.findByRole('button', { name: 'Today' }))
  await waitFor(() => expect(dateNow()).toBe(today))
})

const day = '2026-11-17' // a Tuesday; the week is 16–22 Nov
const query = (from: string, to: string, staffId?: string) =>
  `from=${from}&to=${to}${staffId ? `&staffId=${staffId}` : ''}&includePast=true`
const booking = {
  id: '00000000-0000-4000-8000-000000000031',
  staffId: staff[0].id,
  clientId: '00000000-0000-4000-8000-000000000041',
  startsAt: '2026-11-17T03:00:00Z', // 10:00 in Bangkok
  endsAt: '2026-11-17T04:00:00Z',
  status: 'BOOKED',
  clientName: 'Olga',
  clientPhone: '+66000000',
  note: null,
  groupId: null,
  oneOffSessionId: null,
}
const petr = {
  ...staff[0],
  id: '00000000-0000-4000-8000-000000000022',
  name: 'Petr',
}

test('the day view has a column per master and the bookings of the day, past meetings asked for', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, [...staff, petr]],
    [`GET /api/businesses/${businessId}/appointments?${query(day, day)}`]: [
      200,
      [booking],
    ],
    [`GET /api/businesses/${businessId}/slots?${query(day, day)}`]: [200, []],
  })
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  expect(await within(grid).findByText(/Olga/)).toBeTruthy()
  // Vera has the booking; Petr has no hours that day and says so.
  expect(within(grid).getByRole('group', { name: 'Vera' })).toBeTruthy()
  expect(
    within(grid).getByRole('group', { name: 'Petr Not working' }),
  ).toBeTruthy()
  // The bar says when, not only whom (the kit's own time range is for screen readers).
  expect(within(grid).getByText('Olga').closest('button')?.textContent).toMatch(
    /10:00 Olga$/,
  )
  expect(api.calls.map((c) => c.route)).toContain(
    `GET /api/businesses/${businessId}/slots?${query(day, day)}`,
  )
})

test('the grid is the whole day, whatever the bookings, so the morning can be scrolled to', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [`GET /api/businesses/${businessId}/appointments?${query(day, day)}`]: [
      200,
      [booking],
    ],
    [`GET /api/businesses/${businessId}/slots?${query(day, day)}`]: [200, []],
  })
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  await within(grid).findByText(/Olga/)
  // The grid starts at midnight, but the first hour's label is not drawn.
  expect(within(grid).queryByText('00:00')).toBeNull()
  expect(within(grid).getByText('01:00')).toBeTruthy()
  expect(within(grid).getByText('23:00')).toBeTruthy()
})

test('on a phone the day view shows one master, chosen in a picker, whatever the address says', async () => {
  screenIs.phone = true
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, [...staff, petr]],
    [`GET /api/businesses/${businessId}/appointments?${query(day, day)}`]: [
      200,
      [booking],
    ],
    [`GET /api/businesses/${businessId}/slots?${query(day, day)}`]: [200, []],
  })
  // An address from the desktop: a master who is no longer in the team.
  renderApp(
    `/calendar?date=${day}&staffId=00000000-0000-4000-8000-0000000000ff`,
  )

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  expect(await within(grid).findByText(/Olga/)).toBeTruthy()
  expect(within(grid).getByRole('group', { name: 'Vera' })).toBeTruthy()
  expect(within(grid).queryByRole('group', { name: 'Petr' })).toBeNull()
  expect(screen.getByRole('combobox', { name: 'Master' })).toBeTruthy()
})

test('the week view has a column per day of one master', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [`GET /api/businesses/${businessId}/appointments?${query('2026-11-16', '2026-11-22', staff[0].id)}`]:
      [200, [booking]],
    [`GET /api/businesses/${businessId}/slots?${query('2026-11-16', '2026-11-22', staff[0].id)}`]:
      [200, []],
  })
  renderApp(`/calendar?view=week&date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  expect(await within(grid).findByText(/Olga/)).toBeTruthy()
  expect(within(grid).getAllByRole('group')).toHaveLength(7)
})

test("last week's meeting stays on the grid and says it is over", async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-25T12:00:00Z'))
  const meeting = {
    staffId: staff[0].id,
    startsAt: '2026-11-17T11:00:00Z', // 18:00 in Bangkok
    endsAt: '2026-11-17T12:00:00Z',
    title: 'Judo',
    description: null,
    capacity: 8,
    booked: 3,
    full: false,
    groupId: '00000000-0000-4000-8000-000000000041',
    oneOffSessionId: null,
  }
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [`GET /api/businesses/${businessId}/appointments?${query('2026-11-16', '2026-11-22', staff[0].id)}`]:
      [200, []],
    [`GET /api/businesses/${businessId}/slots?${query('2026-11-16', '2026-11-22', staff[0].id)}`]:
      [200, [meeting]],
  })
  renderApp(`/calendar?view=week&date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  expect(
    await within(grid).findByText(/Judo: 5 of 8 free \(ended\)/),
  ).toBeTruthy()
})

test('a failed load says so and offers to try again', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [`GET /api/businesses/${businessId}/appointments?${query(day, day)}`]: [
      500,
    ],
    [`GET /api/businesses/${businessId}/slots?${query(day, day)}`]: [200, []],
  })
  renderApp(`/calendar?date=${day}`)
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
})

const free = {
  staffId: staff[0].id,
  startsAt: '2026-11-17T05:00:00Z', // 12:00 in Bangkok
  endsAt: '2026-11-17T06:00:00Z',
  title: null,
  description: null,
  capacity: 1,
  booked: 0,
  full: false,
  groupId: null,
  oneOffSessionId: null,
}
const listUrl = `GET /api/businesses/${businessId}/appointments?${query(day, day)}`
const slotsUrl = `GET /api/businesses/${businessId}/slots?${query(day, day)}`

// A morning in Bangkok, before the free hour (12:00 there).
const beforeFree = () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T01:00:00Z'))
}

// The picker's way to a person not in the base: the phone first, then a name.
async function fillNewClient(dialog: HTMLElement) {
  fireEvent.click(within(dialog).getByRole('button', { name: 'New client' }))
  fireEvent.change(within(dialog).getByLabelText('Phone'), {
    target: { value: '+66 81 234 5678' },
  })
  fireEvent.change(await within(dialog).findByLabelText('Name'), {
    target: { value: 'Olga' },
  })
}

// What the picker asks of the back while the client is typed: the search list
// and the lookup of the phone — nobody yet.
const clientRoutes: Record<string, [number, unknown]> = {
  [`GET /api/businesses/${businessId}/clients?limit=20`]: [
    200,
    { items: [], total: 0 },
  ],
  [`GET /api/businesses/${businessId}/clients?phone=%2B66812345678`]: [
    200,
    { items: [], total: 0 },
  ],
}

// The button is on the toolbar from the start but off until the grid's data is
// in, so wait for the grid.
async function newBookingButton() {
  await screen.findByRole('group', { name: 'Bookings' })
  return screen.findByRole('button', { name: 'New booking' })
}

async function fillNewBooking() {
  fireEvent.click(await newBookingButton())
  const dialog = await screen.findByRole('dialog')
  await fillNewClient(dialog)
  return dialog
}

test('an address with newBooking opens the New booking dialog (from the cabinet home)', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
  })
  const { router } = renderApp(`/calendar?date=${day}&newBooking=true`)

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByRole('button', { name: 'Book' })).toBeTruthy()
  // The flag opens it once: not left in the address for a reload to repeat.
  await waitFor(() =>
    expect(router.state.location.search).not.toHaveProperty('newBooking'),
  )
})

test('with no free window the flag opens no dialog', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, []],
  })
  renderApp(`/calendar?date=${day}&newBooking=true`)

  await newBookingButton()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('a free hour is booked from the New booking button and shows on the grid', async () => {
  beforeFree()
  let created = false
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: () => [200, created ? [booking] : []],
    [slotsUrl]: [200, [free]],
    [`POST /api/businesses/${businessId}/appointments`]: () => {
      created = true
      return [201, booking]
    },
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await fillNewBooking()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Book' }))

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  expect(await within(grid).findByText(/Olga/)).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(api.calls.find((c) => c.route.startsWith('POST'))?.body).toEqual({
    staffId: staff[0].id,
    startsAt: free.startsAt,
    endsAt: free.endsAt,
    newClient: { name: 'Olga', phone: '+66812345678' },
  })
})

test('a slot taken meanwhile says so, keeps the dialog, reloads the grid and drops the slot', async () => {
  beforeFree()
  let taken = false
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: () => [200, taken ? [] : [free]],
    [`POST /api/businesses/${businessId}/appointments`]: () => {
      taken = true
      return [409, { statusCode: 409, error: 'Conflict', code: 'notFree' }]
    },
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await fillNewBooking()
  const loads = () => api.calls.filter((c) => c.route === listUrl).length
  const before = loads()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Book' }))

  expect(
    await within(dialog).findByText('This time was just taken. Pick another.'),
  ).toBeTruthy()
  expect(screen.getByRole('dialog')).toBeTruthy()
  await waitFor(() => expect(loads()).toBeGreaterThan(before))
  // The taken hour is gone from the choice, so it cannot be sent again.
  await waitFor(() =>
    expect(
      (
        within(dialog).getByRole('button', {
          name: 'Book',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true),
  )
})

test('hours that have passed, or are the masters of nobody on screen, are not offered', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T07:00:00Z')) // after the free hour
  const archived = {
    ...staff[0],
    id: '00000000-0000-4000-8000-000000000023',
    name: 'Gone',
    archived: true,
  }
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, [...staff, archived]],
    [listUrl]: [200, []],
    [slotsUrl]: [
      200,
      [
        free, // passed
        {
          ...free,
          staffId: archived.id,
          startsAt: '2026-11-17T09:00:00Z',
          endsAt: '2026-11-17T10:00:00Z',
        }, // ahead, but not a column on screen
      ],
    ],
  })
  renderApp(`/calendar?date=${day}`)

  const button = await newBookingButton()
  expect((button as HTMLButtonElement).disabled).toBe(true)
})

const judo = {
  staffId: staff[0].id,
  startsAt: '2026-11-17T11:00:00Z', // 18:00 in Bangkok
  endsAt: '2026-11-17T12:00:00Z',
  title: 'Judo',
  description: null,
  capacity: 3,
  booked: 1,
  full: false,
  groupId: '00000000-0000-4000-8000-000000000041',
  oneOffSessionId: null,
}
const seatOf = (id: string, clientName: string) => ({
  ...booking,
  id,
  clientName,
  startsAt: judo.startsAt,
  endsAt: judo.endsAt,
  groupId: judo.groupId,
})
const meetingUrls = {
  list: `GET /api/businesses/${businessId}/appointments?${query(day, day)}`,
  slots: `GET /api/businesses/${businessId}/slots?${query(day, day)}`,
}

test('a seat is added to a group meeting and the count grows', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T01:00:00Z'))
  let added = false
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: () => [
      200,
      added
        ? [seatOf('a1', 'Anna'), seatOf('a2', 'Olga')]
        : [seatOf('a1', 'Anna')],
    ],
    [meetingUrls.slots]: () => [200, [{ ...judo, booked: added ? 2 : 1 }]],
    [`POST /api/businesses/${businessId}/appointments`]: () => {
      added = true
      return [201, seatOf('a2', 'Olga')]
    },
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: 2 of 3 free/))

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText('Free 2 of 3')).toBeTruthy()
  expect(within(dialog).getByText('Anna')).toBeTruthy()
  await fillNewClient(dialog)
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add' }))

  expect(await within(dialog).findByText('Free 1 of 3')).toBeTruthy()
  expect(within(dialog).getByText('Olga')).toBeTruthy()
  expect(api.calls.find((c) => c.route.startsWith('POST'))?.body).toEqual({
    staffId: staff[0].id,
    startsAt: judo.startsAt,
    endsAt: judo.endsAt,
    newClient: { name: 'Olga', phone: '+66812345678' },
    groupId: judo.groupId,
  })
})

test('a group meeting is one seats line, and a booked client is a link to their page', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T01:00:00Z'))
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [200, [seatOf('a1', 'Anna')]],
    [meetingUrls.slots]: [200, [judo]],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: 2 of 3 free/))

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText('Free 2 of 3')).toBeTruthy()
  expect(within(dialog).queryByText(/Nobody has booked yet/)).toBeNull()
  const list = within(dialog).getByRole('list', { name: 'Booked' })
  expect(
    within(list).getByRole('link', { name: /Anna/ }).getAttribute('href'),
  ).toBe(`/clients/${booking.clientId}`)
})

test('a group meeting nobody booked says so in the same line', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T01:00:00Z'))
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [200, []],
    [meetingUrls.slots]: [200, [{ ...judo, booked: 0 }]],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: 3 of 3 free/))

  const dialog = await screen.findByRole('dialog')
  expect(
    within(dialog).getByText('Free 3 of 3 · nobody has booked yet'),
  ).toBeTruthy()
  expect(within(dialog).queryByRole('list', { name: 'Booked' })).toBeNull()
})

test("a meeting's seats line follows the slot's count, not the list of bookings", async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T01:00:00Z'))
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [200, []],
    [meetingUrls.slots]: [200, [judo]],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: 2 of 3 free/))

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText('Free 2 of 3')).toBeTruthy()
})

test('a full meeting, and one that is over, show their seats and cannot take another', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T01:00:00Z'))
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [200, [seatOf('a1', 'Anna')]],
    [meetingUrls.slots]: [
      200,
      [{ ...judo, capacity: 1, booked: 1, full: true }],
    ],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: 0 of 1 free/))

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText('Anna')).toBeTruthy()
  expect(within(dialog).getByText('Every place is taken.')).toBeTruthy()
  expect(within(dialog).queryByRole('button', { name: 'Add' })).toBeNull()
})

test("last week's meeting shows its bookings and no way to add one", async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-25T12:00:00Z'))
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [200, [seatOf('a1', 'Anna')]],
    [meetingUrls.slots]: [200, [judo]],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: 2 of 3 free \(ended\)/))

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText('Anna')).toBeTruthy()
  expect(within(dialog).getByText(/meeting is over/)).toBeTruthy()
  expect(within(dialog).queryByRole('button', { name: 'Add' })).toBeNull()
})

test('a meeting that is on takes a walk-in, even over capacity, not a seat', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T11:20:00Z')) // 18:20 in Bangkok
  let added = false
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [200, [seatOf('a1', 'Anna')]],
    [meetingUrls.slots]: () => [
      200,
      [{ ...judo, capacity: 1, booked: added ? 2 : 1, full: true }],
    ],
    [`POST /api/businesses/${businessId}/appointments/walk-ins`]: () => {
      added = true
      return [201, { ...seatOf('a2', 'Olga'), status: 'DONE' }]
    },
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: 0 of 1 free/))

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).queryByRole('button', { name: 'Add' })).toBeNull()
  await fillNewClient(dialog)
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Add someone who came' }),
  )

  expect(await within(dialog).findByText('All 1 taken, +1 over')).toBeTruthy()
  expect(api.calls.find((c) => c.route.includes('walk-ins'))?.body).toEqual({
    staffId: staff[0].id,
    startsAt: judo.startsAt,
    endsAt: judo.endsAt,
    newClient: { name: 'Olga', phone: '+66812345678' },
    groupId: judo.groupId,
  })
})

test.each([
  ['full', 'Every place was just taken.'],
  ['notFree', 'This meeting has changed. Check the calendar and try again.'],
])(
  'a seat refused with %s says what happened, not "full"',
  async (code, text) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-17T01:00:00Z'))
    fakeApi({
      'GET /api/me': [200, account],
      ...clientRoutes,
      [`GET /api/businesses/${businessId}/staff`]: [200, staff],
      [meetingUrls.list]: [200, [seatOf('a1', 'Anna')]],
      [meetingUrls.slots]: [200, [judo]],
      [`POST /api/businesses/${businessId}/appointments`]: [
        409,
        { statusCode: 409, error: 'Conflict', message: code, code },
      ],
    })
    renderApp(`/calendar?date=${day}`)
    const grid = await screen.findByRole('group', { name: 'Bookings' })
    fireEvent.click(await within(grid).findByText(/Judo: 2 of 3 free/))

    const dialog = await screen.findByRole('dialog')
    await fillNewClient(dialog)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add' }))

    expect(await within(dialog).findByText(text)).toBeTruthy()
  },
)

const lapsed = {
  statusCode: 402,
  error: 'Payment Required',
  code: 'subscriptionRequired',
  message: 'x',
}

test('a booking refused for a lapsed subscription says so and links the owner to it', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
    [`POST /api/businesses/${businessId}/appointments`]: [402, lapsed],
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await fillNewBooking()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Book' }))

  expect(
    await within(dialog).findByText(
      'The subscription has ended: new bookings are off',
    ),
  ).toBeTruthy()
  expect(
    within(dialog)
      .getByRole('link', { name: 'Subscription' })
      .getAttribute('href'),
  ).toBe('/billing')
  expect(within(dialog).queryByText(/Couldn’t save/)).toBeNull()
})

test.each([
  ['a seat', 'Add', `POST /api/businesses/${businessId}/appointments`],
  [
    'a walk-in',
    'Add someone who came',
    `POST /api/businesses/${businessId}/appointments/walk-ins`,
  ],
])('%s refused for a lapsed subscription says so', async (_, button, post) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  // A meeting that is on takes walk-ins; one ahead, seats.
  vi.setSystemTime(
    new Date(
      button === 'Add' ? '2026-11-17T01:00:00Z' : '2026-11-17T11:20:00Z',
    ),
  )
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [200, [seatOf('a1', 'Anna')]],
    [meetingUrls.slots]: [
      200,
      [
        button === 'Add'
          ? judo
          : { ...judo, capacity: 1, booked: 1, full: true },
      ],
    ],
    [post]: [402, lapsed],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: \d of \d free/))
  const dialog = await screen.findByRole('dialog')
  await fillNewClient(dialog)
  fireEvent.click(within(dialog).getByRole('button', { name: button }))

  expect(
    await within(dialog).findByText(
      'The subscription has ended: new bookings are off',
    ),
  ).toBeTruthy()
})

test('a phone that already has an account says so on the phone field and keeps the dialog', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
    [`POST /api/businesses/${businessId}/appointments`]: [
      409,
      {
        statusCode: 409,
        error: 'Conflict',
        message: 'phoneTaken',
        code: 'phoneTaken',
        clientId: '00000000-0000-4000-8000-000000000099',
      },
    ],
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await fillNewBooking()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Book' }))

  expect(
    await within(dialog).findByText('This number is already a client'),
  ).toBeTruthy()
  expect(within(dialog).queryByText(/just taken/)).toBeNull()
})

const clientsUrl = `GET /api/businesses/${businessId}/clients`
const vera = {
  id: '00000000-0000-4000-8000-000000000051',
  name: 'Vera',
  phone: '+66811111111',
  guardianId: null,
  guardian: null,
  note: null,
  noShowCount: 0,
}
const veraKid = {
  ...vera,
  id: '00000000-0000-4000-8000-000000000052',
  name: 'Vova',
  phone: null,
  guardianId: vera.id,
  guardian: { id: vera.id, name: 'Vera', phone: vera.phone },
}
const found = (...items: object[]): [number, unknown] => [
  200,
  { items, total: items.length },
]

async function pickFromBase(dialog: HTMLElement, name: RegExp) {
  fireEvent.keyDown(within(dialog).getByRole('combobox', { name: 'Client' }), {
    key: 'ArrowDown',
  })
  fireEvent.click(await screen.findByRole('option', { name }))
}

test('a client from the base is booked by id', async () => {
  beforeFree()
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`${clientsUrl}?limit=20`]: found(vera, veraKid),
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
    [`POST /api/businesses/${businessId}/appointments`]: [201, booking],
  })
  renderApp(`/calendar?date=${day}`)
  fireEvent.click(await newBookingButton())
  const dialog = await screen.findByRole('dialog')
  const book = () =>
    within(dialog).getByRole('button', { name: 'Book' }) as HTMLButtonElement
  expect(book().disabled).toBe(true)
  expect(within(dialog).getByText('Choose a client first.')).toBeTruthy()

  await pickFromBase(dialog, /Vova/)
  fireEvent.change(within(dialog).getByLabelText('Note'), {
    target: { value: ' Second visit ' },
  })
  expect(book().disabled).toBe(false)
  fireEvent.click(book())

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(await screen.findByText('Booking created')).toBeTruthy()
  expect(api.calls.find((c) => c.route.startsWith('POST'))?.body).toEqual({
    staffId: staff[0].id,
    startsAt: free.startsAt,
    endsAt: free.endsAt,
    clientId: veraKid.id,
    note: 'Second visit',
  })
})

test('an address with a booking opens that booking and gives the id up', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
  })
  const { router } = renderApp(
    `/calendar?date=${day}&staffId=${staff[0].id}&booking=${booking.id}`,
  )

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText(/Olga/)).toBeTruthy()
  await waitFor(() =>
    expect(router.state.location.search).not.toHaveProperty('booking'),
  )
  expect(screen.getByRole('dialog')).toBeTruthy()
})

test('an address with a client opens the New booking dialog with this client chosen', async () => {
  beforeFree()
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`${clientsUrl}?q=Vera&limit=20`]: found(vera, veraKid),
    [`${clientsUrl}/${vera.id}`]: [
      200,
      { ...vera, dependents: [], visitCount: 0, telegram: null },
    ],
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
    [`POST /api/businesses/${businessId}/appointments`]: [201, booking],
  })
  const { router } = renderApp(
    `/calendar?date=${day}&newBooking=true&clientId=${vera.id}`,
  )

  const dialog = await screen.findByRole('dialog')
  await waitFor(() =>
    expect(
      (
        within(dialog).getByRole('combobox', {
          name: 'Client',
        }) as HTMLInputElement
      ).value,
    ).toBe('Vera'),
  )
  fireEvent.click(within(dialog).getByRole('button', { name: 'Book' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(api.calls.find((c) => c.route.startsWith('POST'))?.body).toMatchObject(
    { clientId: vera.id },
  )
  expect(router.state.location.search).not.toHaveProperty('clientId')
})

test('with a client in the address but no free time the page says so', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`${clientsUrl}/${vera.id}`]: [
      200,
      { ...vera, dependents: [], visitCount: 0, telegram: null },
    ],
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, []],
  })
  renderApp(`/calendar?date=${day}&newBooking=true&clientId=${vera.id}`)

  expect(
    await screen.findByText('No free time on this day. Pick another day.'),
  ).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('the client from the card stays chosen when the dialog is closed and opened again', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`${clientsUrl}?q=Vera&limit=20`]: found(vera, veraKid),
    [`${clientsUrl}/${vera.id}`]: [
      200,
      { ...vera, dependents: [], visitCount: 0, telegram: null },
    ],
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
  })
  renderApp(`/calendar?date=${day}&newBooking=true&clientId=${vera.id}`)
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  fireEvent.click(await newBookingButton())
  const again = await screen.findByRole('dialog')
  await waitFor(() =>
    expect(
      (
        within(again).getByRole('combobox', {
          name: 'Client',
        }) as HTMLInputElement
      ).value,
    ).toBe('Vera'),
  )
  expect(within(again).queryByText('Choose a client first.')).toBeNull()
})

test('the hint to choose a client is not shown while the chosen client loads', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`${clientsUrl}/${vera.id}`]: () =>
      new Promise(() => {}) as unknown as [number, unknown],
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
  })
  renderApp(`/calendar?date=${day}&newBooking=true&clientId=${vera.id}`)

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).queryByText('Choose a client first.')).toBeNull()
})

test('a seat of a group opened by its booking id shows the meeting, not a booking to move', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [
      200,
      [seatOf('00000000-0000-4000-8000-0000000000a1', 'Anna')],
    ],
    [meetingUrls.slots]: [200, [judo]],
  })
  renderApp(
    `/calendar?date=${day}&staffId=${staff[0].id}&booking=00000000-0000-4000-8000-0000000000a1`,
  )
  expect(await screen.findByText('Free 2 of 3')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Move' })).toBeNull()
})

test('a new person on a known phone is booked with the holder as guardian', async () => {
  beforeFree()
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`${clientsUrl}?phone=%2B66812345678`]: found(vera, veraKid),
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
    [`POST /api/businesses/${businessId}/appointments`]: [201, booking],
  })
  renderApp(`/calendar?date=${day}`)
  fireEvent.click(await newBookingButton())
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'New client' }))
  fireEvent.change(within(dialog).getByLabelText('Phone'), {
    target: { value: '+66 81 234 5678' },
  })
  fireEvent.click(
    await within(dialog).findByRole('radio', {
      name: 'A new person on this number',
    }),
  )
  fireEvent.change(within(dialog).getByLabelText('Name'), {
    target: { value: 'Olga' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Book' }))

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(api.calls.find((c) => c.route.startsWith('POST'))?.body).toEqual({
    staffId: staff[0].id,
    startsAt: free.startsAt,
    endsAt: free.endsAt,
    newClient: { name: 'Olga', guardianId: vera.id },
  })
})

test('a walk-in by a client from the base is sent by id, and the picker empties after', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T11:20:00Z'))
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`${clientsUrl}?limit=20`]: found(vera),
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [meetingUrls.list]: [200, [seatOf('a1', 'Anna')]],
    [meetingUrls.slots]: [
      200,
      [{ ...judo, capacity: 1, booked: 1, full: true }],
    ],
    [`POST /api/businesses/${businessId}/appointments/walk-ins`]: [
      201,
      { ...seatOf('a2', 'Vera'), status: 'DONE' },
    ],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Judo: 0 of 1 free/))
  const dialog = await screen.findByRole('dialog')
  await pickFromBase(dialog, /Vera/)
  const add = () =>
    within(dialog).getByRole('button', {
      name: 'Add someone who came',
    }) as HTMLButtonElement
  fireEvent.click(add())

  await waitFor(() => expect(add().disabled).toBe(true))
  expect(
    api.calls.find((c) => c.route.includes('walk-ins'))?.body,
  ).toMatchObject({ clientId: vera.id, groupId: judo.groupId })
})

test("a booking's dialog links the client's name to their card", async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Olga/))
  const dialog = await screen.findByRole('dialog')

  expect(
    within(dialog)
      .getByRole('link', { name: /^Olga\b/ })
      .getAttribute('href'),
  ).toBe(`/clients/${booking.clientId}`)
  expect(
    within(dialog).getByRole('link', { name: 'Call' }).getAttribute('href'),
  ).toBe('tel:+66000000')
  expect(within(dialog).getByRole('status').textContent).toBe('Booked')
})

test('after «number taken» the phone is looked up again and shows whose it is', async () => {
  beforeFree()
  let taken = false
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`${clientsUrl}?phone=%2B66812345678`]: () =>
      taken ? found(vera, veraKid) : found(),
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [free]],
    [`POST /api/businesses/${businessId}/appointments`]: () => {
      taken = true
      return [409, { statusCode: 409, code: 'phoneTaken', clientId: vera.id }]
    },
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await fillNewBooking()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Book' }))

  expect(
    await within(dialog).findByRole('radio', { name: 'Vera' }),
  ).toBeTruthy()
})

const statusUrl = `PATCH /api/businesses/${businessId}/appointments/${booking.id}/status`

test('a booking is confirmed from its dialog and shows the new status', async () => {
  beforeFree()
  let status = 'BOOKED'
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: () => [200, [{ ...booking, status }]],
    [slotsUrl]: [200, []],
    [statusUrl]: (body) => {
      status = (body as { status: string }).status
      return [200, { ...booking, status }]
    },
  })
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Olga/))
  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByRole('status').textContent).toBe('Booked')
  // Not started: nothing to mark as done or missed yet.
  expect(
    within(dialog).queryByRole('button', { name: 'Mark as done' }),
  ).toBeNull()
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Client confirmed' }),
  )

  await waitFor(() =>
    expect(within(dialog).getByRole('status').textContent).toBe('Confirmed'),
  )
  expect(api.calls.find((c) => c.route === statusUrl)?.body).toEqual({
    status: 'CONFIRMED',
  })
})

test('a started booking can be marked done or a no-show, and a no-show reloads the slots', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T03:30:00Z')) // inside its hour
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
    [statusUrl]: [200, { ...booking, status: 'NO_SHOW' }],
  })
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Olga/))
  const dialog = await screen.findByRole('dialog')
  expect(
    within(dialog).getByRole('button', { name: 'Mark as done' }),
  ).toBeTruthy()
  const slotLoads = () => api.calls.filter((c) => c.route === slotsUrl).length
  const before = slotLoads()
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Mark as no-show' }),
  )

  await waitFor(() => expect(slotLoads()).toBeGreaterThan(before))
})

test('a booking is cancelled after asking, also a past one, and leaves the grid', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-20T03:00:00Z')) // days after it
  let cancelled = false
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: () => [200, cancelled ? [] : [booking]],
    [slotsUrl]: [200, []],
    [statusUrl]: () => {
      cancelled = true
      return [200, { ...booking, status: 'CANCELLED' }]
    },
  })
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Olga/))
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Cancel booking' }),
  )
  const sure = await screen.findByRole('alertdialog')
  expect(cancelled).toBe(false)
  expect(
    within(sure).getByText(
      'The client gets a message if they have notifications on.',
    ),
  ).toBeTruthy()
  fireEvent.click(within(sure).getByRole('button', { name: 'Cancel booking' }))

  await waitFor(() => expect(within(grid).queryByText(/Olga/)).toBeNull())
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await screen.findByText(/Booking cancelled/)).toBeTruthy()
})

test('a status change the back refuses says so and keeps the dialog', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
    [statusUrl]: [
      409,
      { statusCode: 409, error: 'Conflict', code: 'badTransition' },
    ],
  })
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Olga/))
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Client confirmed' }),
  )

  expect(
    await within(dialog).findByText(
      'This booking has changed. Here it is as it is now.',
    ),
  ).toBeTruthy()
})

const moveUrl = `PATCH /api/businesses/${businessId}/appointments/${booking.id}`
const dayFreeUrl = `GET /api/businesses/${businessId}/slots?from=${day}&to=${day}`

async function openMove() {
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Olga/))
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Move' }))
  return screen.findByRole('dialog', { name: 'Move booking' })
}

test('a booking is moved to a free hour of the day and the grid reloads', async () => {
  beforeFree()
  let moved = false
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: () => [
      200,
      [
        moved
          ? { ...booking, startsAt: free.startsAt, endsAt: free.endsAt }
          : booking,
      ],
    ],
    [slotsUrl]: [200, []],
    [dayFreeUrl]: [200, [free]],
    [moveUrl]: () => {
      moved = true
      return [200, { ...booking, startsAt: free.startsAt, endsAt: free.endsAt }]
    },
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await openMove()
  await waitFor(() =>
    expect(
      (
        within(dialog).getByRole('button', {
          name: 'Move',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  )
  fireEvent.click(within(dialog).getByRole('button', { name: 'Move' }))

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(api.calls.find((c) => c.route === moveUrl)?.body).toEqual({
    staffId: staff[0].id,
    startsAt: free.startsAt,
    endsAt: free.endsAt,
  })
})

test('a time taken meanwhile says so, keeps the dialog and reloads the free hours', async () => {
  beforeFree()
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
    [dayFreeUrl]: [200, [free]],
    [moveUrl]: [409, { statusCode: 409, error: 'Conflict', code: 'notFree' }],
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await openMove()
  await waitFor(() =>
    expect(
      (
        within(dialog).getByRole('button', {
          name: 'Move',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  )
  const loads = () => api.calls.filter((c) => c.route === dayFreeUrl).length
  const before = loads()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Move' }))

  expect(
    await within(dialog).findByText('This time was just taken. Pick another.'),
  ).toBeTruthy()
  await waitFor(() => expect(loads()).toBeGreaterThan(before))
})

test('a finished booking has no Move', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, [{ ...booking, status: 'DONE' }]],
    [slotsUrl]: [200, []],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Olga/))
  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).queryByRole('button', { name: 'Move' })).toBeNull()
})

const petrsHour = {
  ...free,
  staffId: petr.id,
  startsAt: '2026-11-17T02:00:00Z', // 09:00 in Bangkok, earlier than Vera's
  endsAt: '2026-11-17T03:00:00Z',
}

test("the move offers the booking's own master first, not whoever comes first", async () => {
  beforeFree()
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, [...staff, petr]],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
    [dayFreeUrl]: [200, [petrsHour, free]],
    [moveUrl]: [200, booking],
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await openMove()
  await waitFor(() =>
    expect(
      (
        within(dialog).getByRole('button', {
          name: 'Move',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  )
  fireEvent.click(within(dialog).getByRole('button', { name: 'Move' }))

  await waitFor(() =>
    expect(api.calls.find((c) => c.route === moveUrl)?.body).toEqual({
      staffId: staff[0].id,
      startsAt: free.startsAt,
      endsAt: free.endsAt,
    }),
  )
})

test('an hour taken meanwhile is not swapped for another: Move waits for a new choice', async () => {
  beforeFree()
  let taken = false
  const api = fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, [...staff, petr]],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
    [dayFreeUrl]: () => [200, taken ? [petrsHour] : [free, petrsHour]],
    [moveUrl]: () => {
      taken = true
      return [409, { statusCode: 409, error: 'Conflict', code: 'notFree' }]
    },
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await openMove()
  const move = () =>
    within(dialog).getByRole('button', { name: 'Move' }) as HTMLButtonElement
  await waitFor(() => expect(move().disabled).toBe(false))
  fireEvent.click(move())

  await within(dialog).findByText('This time was just taken. Pick another.')
  await waitFor(() => expect(move().disabled).toBe(true))
  expect(api.calls.filter((c) => c.route === moveUrl)).toHaveLength(1)
})

test('a cancel the back refuses says so in the question', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
    [statusUrl]: [
      409,
      { statusCode: 409, error: 'Conflict', code: 'badTransition' },
    ],
  })
  renderApp(`/calendar?date=${day}`)
  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click(await within(grid).findByText(/Olga/))
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Cancel booking' }),
  )
  const sure = await screen.findByRole('alertdialog')
  fireEvent.click(within(sure).getByRole('button', { name: 'Cancel booking' }))

  expect(
    await within(sure).findByText(
      'This booking has changed. Here it is as it is now.',
    ),
  ).toBeTruthy()
})

test('Back from the move keeps the chosen hour, in the same single dialog', async () => {
  beforeFree()
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, [...staff, petr]],
    [listUrl]: [200, [booking]],
    [slotsUrl]: [200, []],
    [dayFreeUrl]: [200, [free, petrsHour]],
    [moveUrl]: [200, booking],
  })
  renderApp(`/calendar?date=${day}`)
  const dialog = await openMove()
  const field = () =>
    dialog.querySelector('input[aria-haspopup="listbox"]') as HTMLInputElement
  await waitFor(() => expect(field().value).toContain('Vera'))
  fireEvent.keyDown(field(), { key: 'ArrowDown' })
  fireEvent.change(field(), { target: { value: 'Petr' } })
  fireEvent.click(await screen.findByRole('option', { name: /Petr/ }))
  await waitFor(() => expect(field().value).toContain('Petr'))

  fireEvent.click(within(dialog).getByRole('button', { name: 'Back' }))
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  fireEvent.click(await screen.findByRole('button', { name: 'Move' }))
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  await waitFor(() =>
    expect(
      (
        document.querySelector(
          'input[aria-haspopup="listbox"]',
        ) as HTMLInputElement
      ).value,
    ).toContain('Petr'),
  )
})

test('Today is never disabled: on today it keeps the date', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T12:00:00Z'))
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, staff],
    [`GET /api/businesses/${businessId}/appointments?${query(day, day)}`]: [
      200,
      [],
    ],
    [`GET /api/businesses/${businessId}/slots?${query(day, day)}`]: [200, []],
  })
  const { router } = renderApp(`/calendar?date=${day}`)

  const today = (await screen.findByRole('button', {
    name: 'Today',
  })) as HTMLButtonElement
  expect(today.disabled).toBe(false)
  fireEvent.click(today)
  await screen.findByRole('group', { name: 'Bookings' })
  expect((router.state.location.search as { date?: string }).date).toBe(day)
})

const archivedPetr = { ...petr, archived: true }
const petrBooking = {
  ...booking,
  id: '00000000-0000-4000-8000-000000000032',
  staffId: petr.id,
  clientName: 'Pavel',
}
const calendarOf = (
  team: unknown[],
  appointments: unknown[],
  [from, to] = [day, day],
) =>
  fakeApi({
    'GET /api/me': [200, account],
    ...clientRoutes,
    [`GET /api/businesses/${businessId}/staff`]: [200, team],
    [`GET /api/businesses/${businessId}/appointments?${query(from, to)}`]: [
      200,
      appointments,
    ],
    [`GET /api/businesses/${businessId}/slots?${query(from, to)}`]: [200, []],
  })

test('an archived master keeps a column while they have bookings', async () => {
  calendarOf([archivedPetr, ...staff], [booking, petrBooking])
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  expect(await within(grid).findByText('Pavel')).toBeTruthy()
  expect(within(grid).getByRole('group', { name: 'Petr' })).toBeTruthy()
})

test('an archived master with nothing booked that day has no column', async () => {
  calendarOf([...staff, archivedPetr], [booking])
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  expect(await within(grid).findByText('Olga')).toBeTruthy()
  expect(within(grid).queryByRole('group', { name: /Petr/ })).toBeNull()
})

test('the only master archived: their bookings are still on the calendar', async () => {
  calendarOf([archivedPetr], [petrBooking])
  renderApp(`/calendar?date=${day}`)

  expect(await screen.findByText('Pavel')).toBeTruthy()
})

test('only archived masters and an empty day: the dates can still be paged', async () => {
  calendarOf([archivedPetr], [])
  renderApp(`/calendar?date=${day}`)

  expect(await screen.findByRole('button', { name: 'Next day' })).toBeTruthy()
  expect(screen.getByText(/There are no masters to show yet/)).toBeTruthy()
})

test('a seat with an archived master, whose meeting is gone, is shown by itself', async () => {
  calendarOf(
    [...staff, archivedPetr],
    [{ ...petrBooking, groupId: '00000000-0000-4000-8000-000000000051' }],
  )
  renderApp(`/calendar?date=${day}`)

  const grid = await screen.findByRole('group', { name: 'Bookings' })
  fireEvent.click((await within(grid).findByText('Pavel')).closest('button')!)

  const dialog = await screen.findByRole('dialog')
  // A seat is not moved to a free hour: it would stop being a seat.
  expect(within(dialog).queryByRole('button', { name: 'Move' })).toBeNull()
})
