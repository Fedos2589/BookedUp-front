// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { deferredAnswer, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

beforeEach(() => {
  // Only the clock: the times offered for a move start from "today".
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-23T10:00:00Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const MANAGED = 'GET /api/public/bookings/secret-token'
const BUSINESS = 'GET /api/public/businesses/judo'

const judo = {
  name: 'Judo Kids',
  slug: 'judo',
  timeZone: 'Europe/Berlin',
  channels: { telegram: false, whatsapp: true, push: false, email: false },
  pushKey: null,
  maxDaysAhead: 13,
  clientSignIn: true,
  bookingOpen: true,
  masters: [],
}

const managed = (over = {}, canChange = true) => ({
  business: { name: 'Judo Kids', slug: 'judo', timeZone: 'Europe/Berlin' },
  booking: {
    staffId: '11111111-1111-4111-8111-111111111111',
    staffName: 'Anna',
    startsAt: '2026-11-24T09:00:00.000Z',
    endsAt: '2026-11-24T10:00:00.000Z',
    title: null,
    status: 'BOOKED',
    groupId: null,
    oneOffSessionId: null,
    ...over,
  },
  canChange,
  notifications: { telegram: false, whatsapp: false, push: [], email: null },
})

test('shows the booking in the business time zone', async () => {
  fakeApi({ [MANAGED]: [200, managed()] })
  renderApp('/book/judo/manage/secret-token')

  expect(
    await screen.findByRole('heading', { name: 'Your booking' }),
  ).toBeTruthy()
  expect(screen.getByText('Judo Kids')).toBeTruthy()
  // 09:00Z is 10:00 in Berlin.
  expect(await screen.findByText(/10:00–11:00/)).toBeTruthy()
  expect(screen.getByText(/Anna/)).toBeTruthy()
  expect(screen.getByText('Tuesday, November 24')).toBeTruthy()
  expect(screen.getByText('Booked')).toBeTruthy()
  expect(screen.queryByRole('link', { name: /Open booking/ })).toBeNull()
})

test('the business contacts are under the booking', async () => {
  fakeApi({
    [MANAGED]: [200, managed()],
    [BUSINESS]: [200, { ...judo, phone: '+79994067567' }],
  })
  renderApp('/book/judo/manage/secret-token')

  const call = await screen.findByRole('link', { name: /Call/ })
  expect(call.getAttribute('href')).toBe('tel:+79994067567')
  // One main action per page: «Change time» is the only solid blue button.
  const solidBlue = Array.from(document.querySelectorAll('a, button')).filter(
    (el) => /solid/.test(el.className) && /blue/.test(el.className),
  )
  expect(solidBlue.map((el) => el.textContent)).toEqual(['Change time'])
})

test('an unknown link says it does not work', async () => {
  fakeApi({ [MANAGED]: [404, { statusCode: 404, message: 'Not found' }] })
  renderApp('/book/judo/manage/secret-token')

  expect(await screen.findByText("This link doesn't work")).toBeTruthy()
  expect(screen.getByText(/cut off when it was forwarded/)).toBeTruthy()
  expect(
    screen
      .getByRole('link', { name: 'Open the booking page' })
      .getAttribute('href'),
  ).toBe('/book/judo')
})

const CANCEL = 'POST /api/public/bookings/secret-token/cancel'

const openCancel = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }))
  return screen.findByRole('button', { name: 'Yes, cancel' })
}

test('cancels after a confirmation', async () => {
  const api = fakeApi({
    [MANAGED]: [200, managed()],
    [CANCEL]: [201, {}],
  })
  renderApp('/book/judo/manage/secret-token')

  fireEvent.click(await openCancel())

  await waitFor(() =>
    expect(api.calls.some((c) => c.route === CANCEL)).toBe(true),
  )
})

test('the cancel question names the booking and keeps it by default', async () => {
  fakeApi({ [MANAGED]: [200, managed()] })
  renderApp('/book/judo/manage/secret-token')

  await openCancel()

  expect(screen.getByText(/Tuesday, November 24, 10:00/)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Keep it' })).toBeTruthy()
})

test('a time zone this browser does not know still gives a whole question', async () => {
  fakeApi({
    [MANAGED]: [
      200,
      {
        ...managed(),
        business: { name: 'Judo Kids', slug: 'judo', timeZone: 'Mars/Base' },
      },
    ],
  })
  renderApp('/book/judo/manage/secret-token')

  await openCancel()

  expect(screen.getByText('Cancel this booking?')).toBeTruthy()
})

test('shows the cancelled status without the cancel button afterwards', async () => {
  const api = fakeApi({
    [MANAGED]: [200, managed()],
    [CANCEL]: [201, {}],
  })
  renderApp('/book/judo/manage/secret-token')
  fireEvent.click(await openCancel())
  api.set(MANAGED, [200, managed({ status: 'CANCELLED' }, false)])

  expect(await screen.findByText('Cancelled')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Cancel booking' })).toBeNull()
})

test('a cancelled booking says so and leads to booking again', async () => {
  const api = fakeApi({
    [MANAGED]: [200, managed()],
    [CANCEL]: [201, {}],
  })
  renderApp('/book/judo/manage/secret-token')

  fireEvent.click(await openCancel())
  api.set(MANAGED, [200, managed({ status: 'CANCELLED' }, false)])
  fireEvent.click(await screen.findByRole('button', { name: 'Yes, cancel' }))

  expect(
    await screen.findByText('The booking is cancelled. The master is told.'),
  ).toBeTruthy()
  expect(
    screen.getByRole('link', { name: 'Book again' }).getAttribute('href'),
  ).toBe('/book/judo')
  // Focus goes to the heading, not to <body>, once the cancel button is gone.
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: 'Your booking' }),
  )
  expect(screen.queryByRole('link', { name: 'All my bookings' })).toBeNull()
})

test('a booking that cannot change has no cancel button', async () => {
  fakeApi({ [MANAGED]: [200, managed({ status: 'DONE' }, false)] })
  renderApp('/book/judo/manage/secret-token')

  expect(await screen.findByText('Done')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Cancel booking' })).toBeNull()
})

test('a refused cancel (already started) falls back to read-only', async () => {
  const api = fakeApi({
    [MANAGED]: [200, managed()],
    [CANCEL]: [409, { statusCode: 409, code: 'badTransition', message: 'x' }],
  })
  renderApp('/book/judo/manage/secret-token')
  fireEvent.click(await openCancel())
  api.set(MANAGED, [200, managed({ status: 'DONE' }, false)])

  expect(await screen.findByText('Done')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Cancel booking' })).toBeNull()
})

const ANNA = '11111111-1111-4111-8111-111111111111'
const SLOTS =
  'GET /api/public/businesses/judo/slots?from=2026-11-23&to=2026-12-05'
const MOVE = 'PATCH /api/public/bookings/secret-token'

const business = {
  ...judo,
  masters: [
    { id: ANNA, name: 'Anna', scheduleMode: 'HOURS' },
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Boris',
      scheduleMode: 'HOURS',
    },
  ],
}

const slot = (staffId: string, startsAt: string, endsAt: string) => ({
  staffId,
  startsAt,
  endsAt,
  title: null,
  description: null,
  capacity: 1,
  booked: 0,
  full: false,
  groupId: null,
  oneOffSessionId: null,
})

const movable = () => ({
  [MANAGED]: [200, managed()] as [number, unknown],
  [BUSINESS]: [200, business] as [number, unknown],
  [SLOTS]: [
    200,
    [
      slot(ANNA, '2026-11-25T09:00:00.000Z', '2026-11-25T10:00:00.000Z'),
      slot(ANNA, '2026-11-25T13:00:00.000Z', '2026-11-25T14:00:00.000Z'),
      // A group meeting is not offered to an hours booking (finding 9).
      {
        ...slot(ANNA, '2026-11-25T11:00:00.000Z', '2026-11-25T12:00:00.000Z'),
        title: 'Judo',
        groupId: '44444444-4444-4444-8444-444444444444',
      },
      // Another master's time is not offered: a move stays with the master.
      slot(
        '22222222-2222-4222-8222-222222222222',
        '2026-11-25T15:00:00.000Z',
        '2026-11-25T16:00:00.000Z',
      ),
    ],
  ] as [number, unknown],
})

const openMove = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Change time' }))
  return screen.findByRole('radio', { name: /14:00/ })
}

test('moves the booking to another time of the same master', async () => {
  const api = fakeApi({
    ...movable(),
    [MOVE]: [200, managed()],
  })
  renderApp('/book/judo/manage/secret-token')

  fireEvent.click(await openMove())
  expect(screen.queryByRole('radio', { name: /16:00/ })).toBeNull()
  expect(screen.queryByRole('radio', { name: /12:00/ })).toBeNull()
  api.set(MANAGED, [
    200,
    managed({
      startsAt: '2026-11-25T13:00:00.000Z',
      endsAt: '2026-11-25T14:00:00.000Z',
    }),
  ])
  fireEvent.click(await screen.findByRole('button', { name: 'Move' }))

  await waitFor(() => expect(screen.queryByRole('radio')).toBeNull())
  expect(screen.getByText(/14:00–15:00/)).toBeTruthy()
  expect(
    await screen.findByText('Booking moved to Wednesday, November 25, 14:00'),
  ).toBeTruthy()
  expect(api.calls.find((c) => c.route === MOVE)?.body).toEqual({
    staffId: ANNA,
    startsAt: '2026-11-25T13:00:00.000Z',
    endsAt: '2026-11-25T14:00:00.000Z',
  })
})

// The back refuses only a new booking without a subscription: a move works.
test('a business without a subscription still lets the client move a booking', async () => {
  fakeApi({
    ...movable(),
    [BUSINESS]: [200, { ...business, bookingOpen: false }],
  })
  renderApp('/book/judo/manage/secret-token')

  expect(await openMove()).toBeTruthy()
})

test('a move with no free time does not ask to call: the contacts are already on the page', async () => {
  fakeApi({
    ...movable(),
    [BUSINESS]: [200, { ...business, phone: '+79994067567' }],
    [SLOTS]: [200, []],
  })
  renderApp('/book/judo/manage/secret-token')

  fireEvent.click(await screen.findByRole('button', { name: 'Change time' }))
  await screen.findByText('No free time this day')
  expect(screen.queryByText('Call to book:')).toBeNull()
  expect(screen.getAllByRole('link', { name: /Call/ })).toHaveLength(1)
})

test('a time taken meanwhile is said so and stays on the choice', async () => {
  fakeApi({
    ...movable(),
    [MOVE]: [409, { statusCode: 409, code: 'notFree', message: 'x' }],
  })
  renderApp('/book/judo/manage/secret-token')

  fireEvent.click(await openMove())
  fireEvent.click(await screen.findByRole('button', { name: 'Move' }))

  expect(await screen.findByRole('status')).toBeTruthy()
  expect(screen.getByRole('radio', { name: /14:00/ })).toBeTruthy()
})

test('a move refused because it started falls back to read-only', async () => {
  const api = fakeApi({
    ...movable(),
    [MOVE]: [409, { statusCode: 409, code: 'badTransition', message: 'x' }],
  })
  renderApp('/book/judo/manage/secret-token')

  fireEvent.click(await openMove())
  api.set(MANAGED, [200, managed({ status: 'DONE' }, false)])
  fireEvent.click(await screen.findByRole('button', { name: 'Move' }))

  expect(await screen.findByText('Done')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Change time' })).toBeNull()
  expect(screen.queryByRole('radio')).toBeNull()
})

// Review of #49.
test('a failed cancel says so and keeps the button (finding 2)', async () => {
  fakeApi({
    [MANAGED]: [200, managed()],
    [CANCEL]: [500, { statusCode: 500, message: 'x' }],
  })
  renderApp('/book/judo/manage/secret-token')
  fireEvent.click(await openCancel())

  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Cancel booking' })).toBeTruthy()
})

test('a failed move says so and keeps the choice (finding 2)', async () => {
  fakeApi({
    ...movable(),
    [MOVE]: [500, { statusCode: 500, message: 'x' }],
  })
  renderApp('/book/judo/manage/secret-token')
  fireEvent.click(await openMove())
  fireEvent.click(await screen.findByRole('button', { name: 'Move' }))

  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('radio', { name: /14:00/ })).toBeTruthy()
})

test('a second press while the move is in flight sends nothing (finding 3)', async () => {
  const later = deferredAnswer()
  const api = fakeApi({ ...movable(), [MOVE]: later.answer })
  renderApp('/book/judo/manage/secret-token')
  fireEvent.click(await openMove())
  const move = await screen.findByRole('button', { name: 'Move' })

  fireEvent.click(move)
  // The button shows the request is on its way, and a press now does nothing.
  await waitFor(() => expect(move.getAttribute('aria-busy')).toBe('true'))
  fireEvent.click(move)

  expect(api.calls.filter((c) => c.route === MOVE)).toHaveLength(1)
  later.send([200, managed()])
})

test('changing one’s mind: back from the times to the booking (finding 4)', async () => {
  fakeApi(movable())
  renderApp('/book/judo/manage/secret-token')
  await openMove()

  fireEvent.click(screen.getByRole('button', { name: 'Back' }))

  expect(screen.queryByRole('radio')).toBeNull()
  expect(screen.getByRole('button', { name: 'Cancel booking' })).toBeTruthy()
})

test('times that fail to load keep one main and one heading (finding 5)', async () => {
  fakeApi({
    ...movable(),
    [SLOTS]: [500, { statusCode: 500, message: 'x' }],
  })
  renderApp('/book/judo/manage/secret-token')
  fireEvent.click(await screen.findByRole('button', { name: 'Change time' }))

  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy()
  expect(screen.getAllByRole('main')).toHaveLength(1)
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
})

test('a booking that can change offers reminders in the business channels', async () => {
  fakeApi({ [MANAGED]: [200, managed()], [BUSINESS]: [200, judo] })
  renderApp('/book/judo/manage/secret-token')

  expect(
    await screen.findByRole('heading', { name: 'Get a reminder' }),
  ).toBeTruthy()
  expect(
    screen.getByRole('switch', { name: 'WhatsApp', checked: false }),
  ).toBeTruthy()
})

test('a cancelled or started booking offers no reminders', async () => {
  fakeApi({
    [MANAGED]: [200, managed({ status: 'CANCELLED' }, false)],
    [BUSINESS]: [200, judo],
  })
  renderApp('/book/judo/manage/secret-token')

  await screen.findByText('Cancelled')
  expect(screen.queryByText('Get a reminder')).toBeNull()
})
