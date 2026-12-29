// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { account, deferredAnswer, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const businessId = account.businesses[0].id
const day = '2026-11-17' // 19:00 in Bangkok at the time set below
const staffUrl = `GET /api/businesses/${businessId}/staff`
const listUrl = `GET /api/businesses/${businessId}/appointments?from=${day}&to=${day}&includePast=true`

const publicUrl = 'GET /api/public/businesses/judo-kids'
const slotsUrl = `GET /api/public/businesses/judo-kids/slots?from=${day}&to=2026-11-30`
const publicBusiness = {
  name: 'Judo Kids',
  slug: 'judo-kids',
  timeZone: 'Asia/Bangkok',
  channels: { telegram: true, whatsapp: false, push: false, email: false },
  pushKey: null,
  maxDaysAhead: 14,
  clientSignIn: true,
  bookingOpen: true,
  masters: [],
}
const freeSlot = (staffId: string) => ({
  staffId,
  startsAt: '2026-11-18T03:00:00.000Z',
  endsAt: '2026-11-18T04:00:00.000Z',
  title: null,
  description: null,
  capacity: 1,
  booked: 0,
  full: false,
  groupId: null,
  oneOffSessionId: null,
})

const vera = {
  id: '00000000-0000-4000-8000-000000000021',
  name: 'Vera',
  userId: account.user.id,
  archived: false,
  scheduleMode: 'HOURS',
}
const petr = {
  ...vera,
  id: '00000000-0000-4000-8000-000000000022',
  name: 'Petr',
  userId: null,
}
const booking = (
  id: string,
  staffId: string,
  startsAt: string,
  name: string,
) => ({
  id,
  staffId,
  clientId: '00000000-0000-4000-8000-000000000041',
  startsAt,
  endsAt: new Date(Date.parse(startsAt) + 3_600_000).toISOString(),
  status: 'BOOKED',
  clientName: name,
  clientPhone: '+66000000',
  note: null,
  groupId: null,
  oneOffSessionId: null,
})
const veras = booking('b1', vera.id, '2026-11-17T03:00:00Z', 'Olga') // 10:00
const petrs = booking('b2', petr.id, '2026-11-17T05:00:00Z', 'Ivan') // 12:00

// A business that clients can already book: the routes every test starts from.
const serve = (routes: Parameters<typeof fakeApi>[0]) =>
  fakeApi({
    [publicUrl]: [200, publicBusiness],
    [slotsUrl]: [200, [freeSlot(vera.id), freeSlot(petr.id)]],
    ...routes,
  })

const asMaster = {
  ...account,
  businesses: [{ ...account.businesses[0], role: 'MASTER' }],
}

const open = () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-17T12:00:00Z'))
  return renderApp('/today')
}

test("the owner sees the booking-link card and today's bookings with their time, client and master", async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera, petr]],
    [listUrl]: [200, [petrs, veras]],
  })
  open()

  expect(
    await screen.findByRole('heading', { name: 'Today, Tue, November 17' }),
  ).toBeTruthy()
  expect(
    await screen.findByRole('heading', { name: 'Your booking page' }),
  ).toBeTruthy()
  const links = await screen.findAllByRole('link', { name: /Olga|Ivan/ })
  expect(links.map((l) => l.textContent)).toEqual([
    '10:00\u2060–\u206011:00Olga · Master: Vera · Ended',
    '12:00\u2060–\u206013:00Ivan · Master: Petr · Ended',
  ])
  expect(links[0].getAttribute('href')).toBe(`/calendar?view=day&date=${day}`)
})

test('what is next comes first; the finished ones wait under «Earlier»', async () => {
  const ended = booking('e', vera.id, '2026-11-17T03:00:00Z', 'Ended Client')
  const next = booking('x', vera.id, '2026-11-17T13:00:00Z', 'Next Client')
  const later = booking('l', vera.id, '2026-11-17T15:00:00Z', 'Later Client')
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, [ended, next, later]],
  })
  open()

  const names = () =>
    screen
      .getAllByRole('link', { name: /(Next|Later|Ended) Client/ })
      .map((link) => /(Next|Later|Ended) Client/.exec(link.textContent!)![0])
  await screen.findByRole('link', { name: /Next Client/ })
  expect(names()).toEqual(['Next Client', 'Later Client'])
  const earlier = screen.getByRole('button', { name: 'Earlier (1)' })
  expect(earlier.getAttribute('aria-expanded')).toBe('false')

  fireEvent.click(earlier)
  expect(earlier.getAttribute('aria-expanded')).toBe('true')
  expect(names()).toEqual(['Next Client', 'Later Client', 'Ended Client'])
})

test('the booking page can be opened as a client sees it', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
  })
  open()

  const link = await screen.findByRole('link', { name: 'Open' })
  expect(link.getAttribute('href')).toBe('/book/judo-kids')
  expect(link.getAttribute('target')).toBe('_blank')
})

test('a master sees only their own bookings and no booking-link card', async () => {
  serve({
    'GET /api/me': [200, asMaster],
    [staffUrl]: [200, [vera, petr]],
    [listUrl]: [200, [veras, petrs]],
  })
  open()

  await screen.findByText('Olga', { exact: false })
  expect(screen.queryByText('Ivan', { exact: false })).toBeNull()
  expect(
    screen.queryByRole('heading', { name: 'Your booking page' }),
  ).toBeNull()
})

test('a day without bookings says so; the owner has the link below, a master has none', async () => {
  const routes = (me: typeof account) => ({
    'GET /api/me': [200, me] as [number, unknown],
    [staffUrl]: [200, [vera]] as [number, unknown],
    [listUrl]: [200, [{ ...veras, status: 'CANCELLED' }]] as [number, unknown],
  })
  serve(routes(account))
  open()

  const empty = await screen.findByRole('heading', {
    name: 'No bookings today',
  })
  expect(empty).toBeTruthy()
  // One way to the link — the card below — not a second button that only
  // scrolls to it; and one blue button on the page, «New booking».
  expect(screen.queryByRole('button', { name: 'Share the link' })).toBeNull()
  expect(await screen.findByRole('button', { name: 'Copy link' })).toBeTruthy()

  cleanup()
  serve(routes(asMaster))
  open()
  await screen.findByRole('heading', { name: 'No bookings today' })
  expect(screen.queryByRole('button', { name: 'Copy link' })).toBeNull()
})

test('a failed list of masters says so and can be asked again', async () => {
  const api = serve({
    'GET /api/me': [200, account],
    [staffUrl]: [500],
    [listUrl]: [200, [veras]],
  })
  open()

  expect(await screen.findByRole('alert')).toBeTruthy()
  api.set(staffUrl, [200, [vera]])
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await waitFor(() => expect(screen.getByText(/Olga/)).toBeTruthy())
})

test('the booking-link card comes after the bookings, and «New booking» leads to the calendar', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, [veras]],
  })
  open()

  const card = await screen.findByRole('heading', { name: 'Your booking page' })
  const olga = await screen.findByRole('link', { name: /Olga/ })
  expect(
    olga.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
  expect(
    screen.getByRole('link', { name: 'New booking' }).getAttribute('href'),
  ).toBe(`/calendar?view=day&date=${day}&newBooking=true`)
})

test('each booking says where it stands: ended, now, next, or what the master set', async () => {
  const at = (hour: number) =>
    `2026-11-17T${String(hour).padStart(2, '0')}:00:00Z`
  // «Now» is 12:00Z. 03Z ended; 11:30Z–12:30Z is on; 13Z is next; 15Z later.
  const ended = booking('e', vera.id, at(3), 'Ended Client')
  const done = {
    ...booking('d', vera.id, at(5), 'Done Client'),
    status: 'DONE',
  }
  const now = {
    ...booking('n', vera.id, '2026-11-17T11:30:00Z', 'Now Client'),
    endsAt: '2026-11-17T12:30:00Z',
  }
  const next = {
    ...booking('x', vera.id, at(13), 'Next Client'),
    status: 'CONFIRMED',
  }
  const later = booking('l', vera.id, at(15), 'Later Client')
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, [ended, done, now, next, later]],
  })
  open()

  const textOf = async (name: RegExp) =>
    (await screen.findByRole('link', { name })).textContent
  fireEvent.click(await screen.findByRole('button', { name: 'Earlier (2)' }))
  expect(await textOf(/Ended Client/)).toContain('Ended')
  expect(await textOf(/Done Client/)).toContain('Done')
  expect(await textOf(/Now Client/)).toContain('Now')
  expect(await textOf(/Next Client/)).toMatch(/Next.*Confirmed|Confirmed.*Next/)
  expect(await textOf(/Later Client/)).not.toMatch(/Ended|Now|Next|Booked/)
})

test('the master is named as the master; not where it would say nothing new', async () => {
  const routes = (me: typeof account, masters: object[]) => ({
    'GET /api/me': [200, me] as [number, unknown],
    [staffUrl]: [200, masters] as [number, unknown],
    [listUrl]: [200, [veras]] as [number, unknown],
  })
  // A master sees only their own bookings: no «Master: …» on each.
  serve(routes(asMaster, [vera, petr]))
  open()
  const own = await screen.findByRole('link', { name: /Olga/ })
  expect(own.textContent).not.toContain('Master:')

  // One master in the business: the same.
  cleanup()
  serve(routes(account, [vera]))
  open()
  expect(
    (await screen.findByRole('link', { name: /Olga/ })).textContent,
  ).not.toContain('Master:')
})

test('a booking the master marked as missed or done is not «Now» or «Next»', async () => {
  const missed = {
    ...booking('m', vera.id, '2026-11-17T11:30:00Z', 'Missed Client'),
    endsAt: '2026-11-17T12:30:00Z',
    status: 'NO_SHOW',
  }
  const ahead = booking('a', vera.id, '2026-11-17T13:00:00Z', 'Ahead Client')
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, [missed, ahead]],
  })
  open()

  const text = async (name: RegExp) =>
    (await screen.findByRole('link', { name })).textContent
  fireEvent.click(await screen.findByRole('button', { name: 'Earlier (1)' }))
  expect(await text(/Missed Client/)).not.toMatch(/Now/)
  expect(await text(/Ahead Client/)).toContain('Next')
})

test('«New booking» is not offered where there is no master to book with', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, []],
    [listUrl]: [200, []],
  })
  open()

  await screen.findByText(/No bookings/)
  expect(screen.queryByRole('link', { name: 'New booking' })).toBeNull()
})

const stepsList = () =>
  screen.queryByRole('list', { name: 'Before clients can book' })

test('a new business with no master: step 1 is open, the others wait', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, []],
    [listUrl]: [200, []],
    [slotsUrl]: [200, []],
  })
  open()

  const list = await screen.findByRole('list', {
    name: 'Before clients can book',
  })
  const items = Array.from(list.querySelectorAll('li')).map(
    (li) => li.textContent,
  )
  expect(items[0]).toContain('Add a master (you can be one)')
  expect(
    within(list.querySelectorAll('li')[0] as HTMLElement).queryByRole('img', {
      name: 'Done',
    }),
  ).toBeNull()
  expect(
    screen
      .getByRole('link', { name: 'Add a master (you can be one)' })
      .getAttribute('href'),
  ).toBe('/team')
  expect(
    screen.queryByRole('heading', { name: 'Your booking page' }),
  ).toBeNull()
})

test('a master without hours: step 1 is ticked, step 2 leads to the schedule', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
    [slotsUrl]: [200, []],
  })
  open()

  const list = await screen.findByRole('list', {
    name: 'Before clients can book',
  })
  const items = Array.from(list.querySelectorAll('li'))
  expect(
    within(items[0] as HTMLElement).getByRole('img', { name: 'Done' }),
  ).toBeTruthy()
  expect(
    within(items[1] as HTMLElement).queryByRole('img', { name: 'Done' }),
  ).toBeNull()
  expect(
    screen
      .getByRole('link', { name: 'Turn on working days' })
      .getAttribute('href'),
  ).toBe('/schedule')
})

test('free time exists: no steps, the booking link is back', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
  })
  open()

  await screen.findByRole('heading', { name: 'Your booking page' })
  expect(stepsList()).toBeNull()
})

test('a master with no hours of their own gets one card to the schedule', async () => {
  serve({
    'GET /api/me': [200, asMaster],
    [staffUrl]: [200, [vera, petr]],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [freeSlot(petr.id)]], // someone else's time is not theirs
  })
  open()

  expect(
    await screen.findByText(
      'Clients can’t book until you turn on your working days',
    ),
  ).toBeTruthy()
  expect(
    screen
      .getByRole('link', { name: 'Turn on working days' })
      .getAttribute('href'),
  ).toBe('/schedule')
})

test('step «send the link» leads to the settings, where the link is', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, []],
    [listUrl]: [200, []],
    [slotsUrl]: [200, []],
  })
  open()

  const send = await screen.findByRole('link', {
    name: 'Send the link to clients',
  })
  expect(send.getAttribute('href')).toBe('/settings')
})

test('nobody books online: the steps are not shown, the link card stays', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
    [publicUrl]: [200, { ...publicBusiness, clientSignIn: false }],
  })
  open()

  await screen.findByRole('heading', { name: 'Your booking page' })
  expect(stepsList()).toBeNull()
})

test('a business without a subscription is not told to set up: its times are off, not missing', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
    [publicUrl]: [200, { ...publicBusiness, bookingOpen: false }],
  })
  open()

  await screen.findByRole('heading', { name: 'Your booking page' })
  expect(stepsList()).toBeNull()
})

test('nobody books online: a master with hours is not told to turn them on', async () => {
  serve({
    'GET /api/me': [200, asMaster],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
    [publicUrl]: [200, { ...publicBusiness, clientSignIn: false }],
  })
  open()

  await screen.findByRole('heading', { name: 'No bookings today' })
  expect(
    screen.queryByText(
      'Clients can’t book until you turn on your working days',
    ),
  ).toBeNull()
})

test('every time taken is still a business with hours', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
    [slotsUrl]: [200, [{ ...freeSlot(vera.id), full: true }]],
  })
  open()

  await screen.findByRole('heading', { name: 'Your booking page' })
  expect(stepsList()).toBeNull()
})

test('while the business is loading, no steps flash', async () => {
  const later = deferredAnswer()
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera]],
    [listUrl]: [200, []],
    [publicUrl]: later.answer,
    [slotsUrl]: [200, []],
  })
  open()

  await screen.findByRole('heading', { name: 'No bookings today' })
  expect(stepsList()).toBeNull()
  later.send([200, publicBusiness])
  await screen.findByRole('list', { name: 'Before clients can book' })
})

test('with a second master archived, their booking today is still told apart', async () => {
  serve({
    'GET /api/me': [200, account],
    [staffUrl]: [200, [vera, { ...petr, archived: true }]],
    [listUrl]: [200, [veras, petrs]],
  })
  open()

  expect(
    (await screen.findByRole('link', { name: /Ivan/ })).textContent,
  ).toContain('Master: Petr')
})
