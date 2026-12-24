// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { deferredAnswer, fakeApi as stubApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

beforeEach(() => {
  // Only the clock: the 14 days asked for start from "today" in the business's zone.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-23T10:00:00Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const HOURS_ANNA = '11111111-1111-4111-8111-111111111111'
const HOURS_BORIS = '22222222-2222-4222-8222-222222222222'
const GROUPS_CARA = '33333333-3333-4333-8333-333333333333'

const BUSINESS = 'GET /api/public/businesses/judo'
const SESSION = 'GET /api/public/client-session'
const PHONE = '+66812345678'
const PHONE_SHOWN = '+66 81 234 5678'

// The client is signed in unless a test says otherwise.
const fakeApi = (routes: Parameters<typeof stubApi>[0]) =>
  stubApi({ [SESSION]: [200, { phone: PHONE }], ...routes })
const SLOTS =
  'GET /api/public/businesses/judo/slots?from=2026-11-23&to=2026-12-05'

// The master field: opened from the keyboard, then an option by its name.
const masterField = () => screen.findByRole('combobox', { name: 'Master' })
const pickMaster = async (name: RegExp | string) => {
  fireEvent.keyDown(await masterField(), { key: 'ArrowDown' })
  fireEvent.click(await screen.findByRole('option', { name }))
}

const business = {
  name: 'Judo Kids',
  slug: 'judo',
  timeZone: 'Europe/Berlin',
  channels: { telegram: false, whatsapp: true, push: false, email: false },
  pushKey: null,
  maxDaysAhead: 13,
  clientSignIn: true,
  bookingOpen: true,
  masters: [
    { id: HOURS_ANNA, name: 'Anna', scheduleMode: 'HOURS' },
    { id: HOURS_BORIS, name: 'Boris', scheduleMode: 'HOURS' },
    { id: GROUPS_CARA, name: 'Cara', scheduleMode: 'GROUPS' },
  ],
}

const slot = (staffId: string, over = {}) => ({
  staffId,
  startsAt: '2026-11-24T09:00:00.000Z',
  endsAt: '2026-11-24T10:00:00.000Z',
  title: null,
  description: null,
  capacity: 1,
  booked: 0,
  full: false,
  groupId: null,
  oneOffSessionId: null,
  ...over,
})

test('the step lists the masters; one without free time is greyed out with the reason', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  renderApp('/book/judo')

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Judo Kids' }),
  ).toBeTruthy()
  fireEvent.keyDown(await masterField(), { key: 'ArrowDown' })
  const anna = await screen.findByRole('option', { name: /Anna/ })
  expect(anna.getAttribute('aria-disabled')).toBeNull()
  const boris = screen.getByRole('option', { name: /Boris/ })
  expect(boris.getAttribute('aria-disabled')).toBe('true')
  expect(boris.textContent).toContain('No free time in the next 2 weeks')
})

test('without Telegram on the server there is no booking, only the way to call', async () => {
  // The times are not even asked for: a failing /slots changes nothing.
  const api = fakeApi({
    [BUSINESS]: [200, { ...business, clientSignIn: false }],
    [SLOTS]: [500, {}],
  })
  renderApp(`/book/judo?staff=${HOURS_ANNA}&slot=x&contacts=true`)

  expect(await screen.findByText("Online booking isn't available")).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Anna/ })).toBeNull()
  expect(api.calls.some((c) => c.route === SLOTS)).toBe(false)
})

test('a business without a subscription takes no booking, and its times are not asked for', async () => {
  const api = fakeApi({
    [BUSINESS]: [200, { ...business, bookingOpen: false }],
    [SLOTS]: [500, {}],
  })
  renderApp(`/book/judo?staff=${HOURS_ANNA}&slot=x&contacts=true`)

  expect(await screen.findByText("Online booking isn't available")).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Anna/ })).toBeNull()
  // Nothing tells the client why: that is the owner's matter.
  expect(screen.queryByText(/subscription|payment/i)).toBeNull()
  expect(api.calls.some((c) => c.route === SLOTS)).toBe(false)
})

test('a business without a subscription still lists the client’s own bookings', async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, bookingOpen: false }],
    [MINE]: [200, { bookings: [mine('b1')] }],
  })
  renderApp('/book/judo')

  expect(await screen.findByText("Online booking isn't available")).toBeTruthy()
  const link = await screen.findByRole('link', { name: /Anna/ })
  expect(link.getAttribute('href')).toBe('/book/judo/my/b1')
})

test('a business without a subscription lets a client without a session confirm their phone', async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, bookingOpen: false }],
    [SESSION]: [200, { phone: null }],
    'POST /api/public/client-login': [
      201,
      { url: 'https://t.me/bot?start=abc' },
    ],
    'GET /api/public/client-login': [200, { status: 'pending' }],
  })
  renderApp('/book/judo')

  expect(await screen.findByText("Online booking isn't available")).toBeTruthy()
  // Nothing is asked of a newcomer until they say they have bookings.
  fireEvent.click(await screen.findByRole('button', { name: 'My bookings' }))
  expect(
    (await screen.findByRole('link', { name: 'Open Telegram' })).getAttribute(
      'href',
    ),
  ).toBe('https://t.me/bot?start=abc')
})

test('a booking refused because the subscription ended while the client was filling in shows the off screen', async () => {
  let open = true
  fakeApi({
    [BUSINESS]: () => [200, { ...business, bookingOpen: open }],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: () => {
      open = false
      return [
        402,
        {
          statusCode: 402,
          error: 'Payment Required',
          code: 'subscriptionRequired',
        },
      ]
    },
  })
  await toContactsFromStart(/Anna/)
  await fillAndBook()

  expect(await screen.findByText("Online booking isn't available")).toBeTruthy()
  expect(screen.queryByText(/just taken/)).toBeNull()
})

test('a 402 whose follow-up read fails still says that booking has closed', async () => {
  let refused = false
  fakeApi({
    [BUSINESS]: () => (refused ? [500, {}] : [200, business]),
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: () => {
      refused = true
      return [402, { statusCode: 402, code: 'subscriptionRequired' }]
    },
  })
  await toContactsFromStart(/Anna/)
  await fillAndBook()

  expect(await screen.findByText(/Online booking has just closed/)).toBeTruthy()
})

test('"Any free master" is chosen and offered when an hours master has a free time', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_BORIS)]],
  })
  renderApp('/book/judo')

  const field = (await masterField()) as HTMLInputElement
  expect(field.value).toBe('Any free master')
  fireEvent.keyDown(field, { key: 'ArrowDown' })
  expect(
    await screen.findByRole('option', { name: 'Any free master' }),
  ).toBeTruthy()
})

test('"Any free master" is not offered when only a groups master has time, or an hours slot is full; that master is chosen', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [
      200,
      [slot(GROUPS_CARA, { groupId: 'g' }), slot(HOURS_ANNA, { full: true })],
    ],
  })
  renderApp('/book/judo')

  const field = (await masterField()) as HTMLInputElement
  expect(field.value).toBe('Cara')
  fireEvent.keyDown(field, { key: 'ArrowDown' })
  await screen.findByRole('option', { name: /Cara/ })
  expect(screen.queryByRole('option', { name: 'Any free master' })).toBeNull()
})

test("a business with no masters still has the step heading and the client's bookings", async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, masters: [] }],
    [SLOTS]: [200, []],
    [MINE]: [200, { bookings: [mine('b1')] }],
  })
  renderApp('/book/judo')

  const heading = await screen.findByRole('heading', {
    name: 'When and with whom',
  })
  expect(document.activeElement).toBe(heading)
  expect(await screen.findByRole('link', { name: /Anna/ })).toBeTruthy()
  expect(screen.getByText('Booked')).toBeTruthy()
  expect(screen.queryByRole('combobox', { name: 'Master' })).toBeNull()
})

test('picking the master already chosen keeps the day and the time', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  const { router } = renderApp(`/book/judo?staff=${HOURS_ANNA}`)
  fireEvent.click(await screen.findByRole('radio', { name: '10:00' }))
  await waitFor(() => expect(router.state.location.search.slot).toBeTruthy())

  await pickMaster(/Anna/)

  expect(router.state.location.search.slot).toBeTruthy()
})

test('a business with one master has no master field', async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, masters: [business.masters[0]] }],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  renderApp('/book/judo')

  await screen.findByRole('radio', { name: '10:00' })
  expect(screen.queryByRole('combobox', { name: 'Master' })).toBeNull()
})

test('an unknown business is "No such page", with no way into the cabinet', async () => {
  fakeApi({ 'GET /api/public/businesses/nope': [404] })
  renderApp('/book/nope')

  expect(await screen.findByText('No such page')).toBeTruthy()
  expect(screen.getByText(/for typos/)).toBeTruthy()
  expect(screen.queryByRole('link', { name: /sign in/i })).toBeNull()
})

test('picking a master puts it in the address and shows only their times', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [
      200,
      [
        slot(HOURS_ANNA),
        slot(HOURS_BORIS, {
          startsAt: '2026-11-24T11:00:00.000Z',
          endsAt: '2026-11-24T12:00:00.000Z',
        }),
      ],
    ],
  })
  const { router } = renderApp('/book/judo')
  await screen.findByRole('radio', { name: '12:00' })

  await pickMaster(/Anna/)

  await waitFor(() =>
    expect(router.state.location.search).toEqual({ staff: HOURS_ANNA }),
  )
  expect(screen.queryByRole('radio', { name: '12:00' })).toBeNull()
  expect(screen.getByRole('radio', { name: '10:00' })).toBeTruthy()
})

test('an address with a master opens with that master chosen', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA), slot(HOURS_BORIS)]],
  })
  renderApp(`/book/judo?staff=${HOURS_BORIS}`)

  expect(((await masterField()) as HTMLInputElement).value).toBe('Boris')
})

test('step 2: the first day with time is chosen; picking a time puts day and time in the address', async () => {
  const at = '2026-11-25T09:00:00.000Z' // Wed 10:00 in Berlin
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [
      200,
      [slot(HOURS_ANNA, { startsAt: at, endsAt: '2026-11-25T10:00:00.000Z' })],
    ],
  })
  const { router } = renderApp(`/book/judo?staff=${HOURS_ANNA}`)

  expect(
    await screen.findByRole('heading', { name: 'When and with whom' }),
  ).toBeTruthy()
  const time = await screen.findByRole('radio', { name: '10:00' })
  fireEvent.click(time)

  expect(router.state.location.search).toEqual({
    staff: HOURS_ANNA,
    day: '2026-11-25',
    slot: `${HOURS_ANNA}|${at}|2026-11-25T10:00:00.000Z||`,
  })
  await waitFor(() =>
    expect(
      screen.getByRole('radio', { name: '10:00' }).getAttribute('aria-checked'),
    ).toBe('true'),
  )
})

test("step 2 names the business zone when it is not the browser's", async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, timeZone: 'Pacific/Kiritimati' }],
    // 23 Nov 10:00 UTC is already the 24th there.
    'GET /api/public/businesses/judo/slots?from=2026-11-24&to=2026-12-06': [
      200,
      [],
    ],
  })
  renderApp(`/book/judo?staff=${HOURS_ANNA}`)

  // Named in words with its offset, not as the IANA name.
  expect(await screen.findByText(/^Times are in .*\(UTC\+14\)$/)).toBeTruthy()
  expect(screen.queryByText(/Pacific\/Kiritimati/)).toBeNull()
})

test('an address naming an unknown master opens with the default master', async () => {
  fakeApi({ [BUSINESS]: [200, business], [SLOTS]: [200, []] })
  renderApp('/book/judo?staff=nobody')

  expect(await screen.findByText('When and with whom')).toBeTruthy()
  expect(((await masterField()) as HTMLInputElement).value).toBe('Anna')
})

test('a failed load is a screen with a heading and "Try again", which asks only what failed', async () => {
  const api = fakeApi({ [BUSINESS]: [503] })
  renderApp('/book/judo')

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: "Couldn't load the booking page.",
    }),
  ).toBeTruthy()
  api.set(BUSINESS, [200, business])
  api.set(SLOTS, [200, [slot(HOURS_ANNA)]])
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await masterField()).toBeTruthy()
  expect(api.calls.map((call) => call.route)).not.toContain(
    'GET /api/public/businesses/judo/slots?from=&to=Invalid%20Date',
  )
  expect(api.calls.every((call) => !call.route.includes('from=&'))).toBe(true)
})

test('a slots refetch that fails keeps the chosen step on screen', async () => {
  const api = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  const { queryClient } = renderApp(`/book/judo?staff=${HOURS_ANNA}`)
  await screen.findByRole('radio', { name: '10:00' })

  api.set(SLOTS, [503])
  await queryClient.refetchQueries({
    queryKey: ['/api/public/businesses/judo/slots'],
  })

  expect(screen.getByRole('radio', { name: '10:00' })).toBeTruthy()
})

test('choosing a master, a day or a time replaces the history entry', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  const { router } = renderApp('/book/judo')

  await pickMaster(/Anna/)
  await screen.findByRole('radio', { name: '10:00' })
  const length = router.history.length
  fireEvent.click(screen.getByRole('radio', { name: '10:00' }))
  await waitFor(() => expect(router.state.location.search.slot).toBeTruthy())

  expect(router.history.length).toBe(length)
})

test('each step puts focus on its heading', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  const { router } = renderApp('/book/judo')

  const step1 = await screen.findByRole('heading', {
    name: 'When and with whom',
  })
  expect(document.activeElement).toBe(step1)
  // The bar is there from the start (so choosing a time moves nothing): off until a time.
  const next = await screen.findByRole('button', { name: 'Continue' })
  expect(next.getAttribute('disabled')).not.toBeNull()
  fireEvent.click(await screen.findByRole('radio', { name: '10:00' }))
  await waitFor(() => expect(next.getAttribute('disabled')).toBeNull())
  fireEvent.click(next)
  const step2 = await screen.findByRole('heading', { name: 'Your details' })
  expect(document.activeElement).toBe(step2)
  router.history.back()
  const back = await screen.findByRole('heading', {
    name: 'When and with whom',
  })
  expect(document.activeElement).toBe(back)
})

test('?staff=any with no free hours opens with the default master, as "any" is not offered', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(GROUPS_CARA, { groupId: 'g' })]],
  })
  renderApp('/book/judo?staff=any')

  expect(((await masterField()) as HTMLInputElement).value).toBe('Cara')
})

const GROUPS_DIMA = '44444444-4444-4444-8444-444444444444'
const classesBusiness = {
  ...business,
  masters: [
    { id: GROUPS_CARA, name: 'Cara', scheduleMode: 'GROUPS' },
    { id: GROUPS_DIMA, name: 'Dima', scheduleMode: 'GROUPS' },
  ],
}

test('a business of classes opens on all its classes, each with its master', async () => {
  fakeApi({
    [BUSINESS]: [200, classesBusiness],
    [SLOTS]: [
      200,
      [
        slot(GROUPS_CARA, { groupId: 'g1', title: 'Pilates', capacity: 6 }),
        slot(GROUPS_DIMA, {
          groupId: 'g2',
          title: 'Judo',
          capacity: 6,
          startsAt: '2026-11-24T11:00:00.000Z',
          endsAt: '2026-11-24T12:00:00.000Z',
        }),
      ],
    ],
  })
  renderApp('/book/judo')

  expect(
    await screen.findByRole('heading', { name: 'Pick a class' }),
  ).toBeTruthy()
  expect(((await masterField()) as HTMLInputElement).value).toBe('All classes')
  expect(await screen.findByText('Pilates · Cara · 6 seats')).toBeTruthy()
  expect(await screen.findByText('Judo · Dima · 6 seats')).toBeTruthy()
})

test("a class's hint is its title and the free seats in words", async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [
      200,
      [
        slot(GROUPS_CARA, {
          groupId: 'g',
          title: 'Pilates',
          capacity: 6,
          booked: 5,
        }),
      ],
    ],
  })
  renderApp(`/book/judo?staff=${GROUPS_CARA}`)

  expect(await screen.findByText('Pilates · 1 seat')).toBeTruthy()
})

const BOOK = 'POST /api/public/businesses/judo/bookings'
const booked = (staffId: string) =>
  [
    201,
    {
      booking: {
        id: 'b1',
        staffId,
        staffName: 'Anna',
        startsAt: '2026-11-24T09:00:00.000Z',
        endsAt: '2026-11-24T10:00:00.000Z',
        title: null,
        groupId: null,
        oneOffSessionId: null,
      },
      phone: PHONE,
      manageLink: 'https://x.test/manage/abc',
    },
  ] as [number, unknown]

const typeInto = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

// From the first step, so the history holds the step behind the contacts.
const toContactsFromStart = async (master: RegExp) => {
  const rendered = renderApp('/book/judo')
  await pickMaster(master)
  // The same time may be on screen before and after: wait for the address.
  await waitFor(() =>
    expect(rendered.router.state.location.search.staff).not.toBe(undefined),
  )
  fireEvent.click(await screen.findByRole('radio', { name: '10:00' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
  return rendered
}

const toContacts = async (staff: string) => {
  const rendered = renderApp(`/book/judo?staff=${staff}`)
  fireEvent.click(await screen.findByRole('radio', { name: '10:00' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
  return rendered
}

test('step 3: the name books the chosen master and time on the confirmed phone', async () => {
  const api = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: booked(HOURS_ANNA),
  })
  await toContacts(HOURS_ANNA)

  const heading = await screen.findByRole('heading', { name: 'Your details' })
  expect(document.activeElement).toBe(heading)
  expect(screen.getByText(/10:00–11:00/)).toBeTruthy()
  expect(screen.getByText(/Anna/)).toBeTruthy()
  expect(await screen.findByText(PHONE_SHOWN)).toBeTruthy()

  typeInto('Name', 'Ira')
  fireEvent.click(screen.getByRole('button', { name: 'Book' }))

  await waitFor(() =>
    expect(api.calls.find((c) => c.route === BOOK)?.body).toEqual({
      staffId: HOURS_ANNA,
      startsAt: '2026-11-24T09:00:00.000Z',
      endsAt: '2026-11-24T10:00:00.000Z',
      name: 'Ira',
    }),
  )
})

test('booking an "any master" time sends no master; a note goes along', async () => {
  const api = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_BORIS)]],
    [BOOK]: booked(HOURS_BORIS),
  })
  await toContacts('any')

  await screen.findByRole('heading', { name: 'Your details' })
  typeInto('Name', 'Ira')
  typeInto('Note (optional)', 'First time')
  fireEvent.click(screen.getByRole('button', { name: 'Book' }))

  await waitFor(() =>
    expect(api.calls.find((c) => c.route === BOOK)?.body).toEqual({
      startsAt: '2026-11-24T09:00:00.000Z',
      endsAt: '2026-11-24T10:00:00.000Z',
      name: 'Ira',
      note: 'First time',
    }),
  )
})

test('step 3 refuses an empty name without asking the back', async () => {
  const api = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)

  await screen.findByRole('heading', { name: 'Your details' })
  fireEvent.click(await screen.findByRole('button', { name: 'Book' }))

  expect(await screen.findByText('Required')).toBeTruthy()
  expect(api.calls.some((c) => c.route === BOOK)).toBe(false)
})

test('the contacts step without a chosen time is step 2', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  renderApp(`/book/judo?staff=${HOURS_ANNA}&contacts=true`)

  expect(await screen.findByText('When and with whom')).toBeTruthy()
  expect(screen.queryByText('Your details')).toBeNull()
})

const fillAndBook = async () => {
  await screen.findByRole('heading', { name: 'Your details' })
  typeInto('Name', 'Ira')
  fireEvent.click(await screen.findByRole('button', { name: 'Book' }))
}

test.each(['notFree', 'full'])(
  'a %s refusal sends the client back to step 2 with a note and fresh times',
  async (code) => {
    const api: ReturnType<typeof fakeApi> = fakeApi({
      [BUSINESS]: [200, business],
      [SLOTS]: [200, [slot(HOURS_ANNA)]],
      [BOOK]: (): [number, unknown] => {
        api.set(SLOTS, [200, []])
        return [409, { statusCode: 409, error: 'Conflict', code }]
      },
    })
    await toContacts(HOURS_ANNA)
    await fillAndBook()

    expect(
      await screen.findByRole('heading', { name: 'When and with whom' }),
    ).toBeTruthy()
    expect(screen.getByText(/That time was just taken/)).toBeTruthy()
    await waitFor(() =>
      expect(api.calls.filter((c) => c.route === SLOTS).length).toBe(2),
    )
    // The fresh times no longer hold it.
    await waitFor(() =>
      expect(screen.queryByRole('radio', { name: '10:00' })).toBeNull(),
    )
  },
)

test('tooManyBookings is said under the button; the form stays', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: [
      409,
      { statusCode: 409, error: 'Conflict', code: 'tooManyBookings' },
    ],
  })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  expect(await screen.findByText(/a lot of bookings to come/)).toBeTruthy()
  expect(screen.getByLabelText('Name')).toBeTruthy()
})

test('tooFar says the time is too far ahead; the form stays', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: [409, { statusCode: 409, error: 'Conflict', code: 'tooFar' }],
  })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  expect(await screen.findByText(/too far ahead/)).toBeTruthy()
  expect(screen.getByLabelText('Name')).toBeTruthy()
})

test('429 asks to try later', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: [429, { statusCode: 429, message: 'Too Many Requests' }],
  })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  expect(await screen.findByText('Too many attempts, try later')).toBeTruthy()
})

test('a 400 naming a field marks that field', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: [
      400,
      {
        statusCode: 400,
        error: 'Bad Request',
        message: ['name: must be shorter than or equal to 100 characters'],
      },
    ],
  })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  expect(await screen.findByText('Check this field')).toBeTruthy()
})

test('any other failure says it could not book', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: [500, { statusCode: 500, message: 'oops' }],
  })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  expect(await screen.findByText("Couldn't book. Try again.")).toBeTruthy()
})

test('step 4: the booking card, a button to its page with what it is for, and the link to copy', async () => {
  fakeApi({
    [BUSINESS]: [
      200,
      { ...business, phone: '+66811112222', telegramUsername: 'judo_kids' },
    ],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: booked(HOURS_ANNA),
  })
  const writeText = vi.fn(async () => {})
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  const heading = await screen.findByRole('heading', { name: 'You are booked' })
  expect(document.activeElement).toBe(heading)
  const open = screen.getByRole('link', { name: /Open booking/ })
  expect(open.getAttribute('href')).toBe('https://x.test/manage/abc')
  expect(open.textContent).not.toMatch(/10:00/)
  expect(screen.getByText(/10:00–11:00/)).toBeTruthy()
  expect(screen.getByText(/Anna/)).toBeTruthy()
  expect(screen.getByText('Move or cancel the booking here.')).toBeTruthy()
  expect(screen.getByRole('link', { name: /Call/ }).getAttribute('href')).toBe(
    'tel:+66811112222',
  )
  expect(screen.getByRole('link', { name: 'Message on Telegram' })).toBeTruthy()
  // The footer names the business too; the step itself doesn't repeat it.
  expect(
    within(screen.getByRole('main')).queryByText(/Judo Kids/, {
      selector: 'p, span',
    }),
  ).toBeNull()
  expect(screen.queryByRole('textbox')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))
  await waitFor(() =>
    expect(writeText).toHaveBeenCalledWith('https://x.test/manage/abc'),
  )
  expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy()
})

test('step 4: when copying fails the link is shown to copy by hand', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: booked(HOURS_ANNA),
  })
  const writeText = vi.fn(async () => {
    throw new Error('denied')
  })
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  await toContacts(HOURS_ANNA)
  await fillAndBook()
  await screen.findByRole('heading', { name: 'You are booked' })

  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

  const field = (await screen.findByLabelText(
    'Your booking link',
  )) as HTMLInputElement
  expect(field.value).toBe('https://x.test/manage/abc')
  expect(field.readOnly).toBe(true)
  expect((await screen.findByText(/Couldn’t copy/)).getAttribute('role')).toBe(
    'alert',
  )
})

test('step 4: «Share» appears only where the browser can share', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: booked(HOURS_ANNA),
  })
  const share = vi.fn(async () => {})
  vi.stubGlobal('navigator', { ...navigator, share })
  await toContacts(HOURS_ANNA)
  await fillAndBook()
  await screen.findByRole('heading', { name: 'You are booked' })

  fireEvent.click(screen.getByRole('button', { name: 'Share' }))

  await waitFor(() =>
    expect(share).toHaveBeenCalledWith({ url: 'https://x.test/manage/abc' }),
  )
})

const MINE = 'GET /api/public/businesses/judo/my-bookings'

const mine = (id: string, over = {}) => ({
  id,
  clientName: 'Ira',
  staffId: HOURS_ANNA,
  staffName: 'Anna',
  startsAt: '2026-11-24T09:00:00.000Z',
  endsAt: '2026-11-24T10:00:00.000Z',
  title: null,
  status: 'BOOKED',
  groupId: null,
  oneOffSessionId: null,
  canChange: true,
  ...over,
})

test('a signed-in client sees their bookings on the step, each a link', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [MINE]: [
      200,
      {
        bookings: [
          mine('b1'),
          mine('b2', {
            startsAt: '2026-11-25T09:00:00.000Z',
            clientName: 'Kid',
          }),
        ],
      },
    ],
  })
  renderApp('/book/judo')

  const links = await screen.findAllByRole('link', { name: /Anna/ })
  expect(links.map((l) => l.getAttribute('href'))).toEqual([
    '/book/judo/my/b1',
    '/book/judo/my/b2',
  ])
  // Two different names: each booking says whose it is.
  expect(links[1].textContent).toContain('Kid')
})

test('with no session the step has no list and asks nothing about bookings', async () => {
  const api = stubApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  renderApp('/book/judo')

  await masterField()
  expect(screen.queryByText('My bookings')).toBeNull()
  expect(api.calls.some((c) => c.route === MINE)).toBe(false)
})

// ---- review of #48 ----

// The times are asked again and the time on screen is no longer among them.
const refetchWithoutTimes = async (
  api: ReturnType<typeof fakeApi>,
  queryClient: { invalidateQueries: () => Promise<void> },
) => {
  api.set(SLOTS, [200, []])
  await queryClient.invalidateQueries()
  await new Promise((resolve) => setTimeout(resolve, 100))
}

test('the contacts form and what is typed survive a slots refetch that no longer lists the time', async () => {
  const api = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  const { queryClient } = await toContacts(HOURS_ANNA)
  await screen.findByRole('heading', { name: 'Your details' })
  typeInto('Name', 'Ira')

  await refetchWithoutTimes(api, queryClient)

  expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ira')
  expect(screen.queryByText('When and with whom')).toBeNull()
})

test('a booking made while the slots refetch still shows the link', async () => {
  const later = deferredAnswer()
  const api = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: later.answer,
  })
  const { queryClient } = await toContacts(HOURS_ANNA)
  await fillAndBook()
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === BOOK)).toBe(true),
  )

  await refetchWithoutTimes(api, queryClient)
  later.send(booked(HOURS_ANNA))

  expect(
    await screen.findByRole('heading', { name: 'You are booked' }),
  ).toBeTruthy()
})

test('Back from the done screen leaves it; the address no longer holds the time', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: booked(HOURS_ANNA),
  })
  const { router } = await toContacts(HOURS_ANNA)
  await fillAndBook()
  await screen.findByRole('heading', { name: 'You are booked' })
  expect(router.state.location.search).not.toHaveProperty('contacts')

  router.history.back()

  expect(
    await screen.findByRole('heading', { name: 'When and with whom' }),
  ).toBeTruthy()
  expect(screen.queryByText('You are booked')).toBeNull()
})

test('after a refusal the step is shown once: no contacts in the address, no extra entry', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: [409, { statusCode: 409, error: 'Conflict', code: 'notFree' }],
  })
  const { router } = await toContactsFromStart(/Anna/)
  const before = router.history.length
  await fillAndBook()
  await screen.findByText(/That time was just taken/)

  expect(router.state.location.search).not.toHaveProperty('contacts')
  expect(router.history.length).toBe(before)
})

test('the "just taken" note does not follow the client to another master', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA), slot(HOURS_BORIS)]],
    [BOOK]: [409, { statusCode: 409, error: 'Conflict', code: 'notFree' }],
  })
  await toContactsFromStart(/Anna/)
  await fillAndBook()
  await screen.findByText(/That time was just taken/)
  await pickMaster(/Boris/)

  await waitFor(() =>
    expect(screen.queryByText(/That time was just taken/)).toBeNull(),
  )
})

test('a field the back refused is focused, and clears when the client edits it', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: [
      400,
      {
        statusCode: 400,
        error: 'Bad Request',
        message: ['name: must be shorter than or equal to 100 characters'],
      },
    ],
  })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  expect(await screen.findByText('Check this field')).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText('Name'))
  typeInto('Name', 'Irina')
  await waitFor(() => expect(screen.queryByText('Check this field')).toBeNull())
})

test('a full meeting named in the address is not bookable: step 2', async () => {
  const key = [
    GROUPS_CARA,
    '2026-11-24T09:00:00.000Z',
    '2026-11-24T10:00:00.000Z',
    'g',
    '',
  ].join('|')
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(GROUPS_CARA, { groupId: 'g', full: true })]],
  })
  renderApp(
    `/book/judo?staff=${GROUPS_CARA}&slot=${encodeURIComponent(key)}&contacts=true`,
  )

  expect(await screen.findByText('When and with whom')).toBeTruthy()
  expect(screen.queryByText('Your details')).toBeNull()
})

test('step 4: turning on WhatsApp for the new booking switches the row on', async () => {
  let on = false
  const api = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: booked(HOURS_ANNA),
    'PUT /api/public/bookings/abc/whatsapp': () => {
      on = true
      return [204, undefined]
    },
    'GET /api/public/bookings/abc': () => [
      200,
      {
        notifications: {
          telegram: false,
          whatsapp: on,
          push: [],
          email: null,
        },
      },
    ],
  })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  // Nothing is fetched until the first switch.
  fireEvent.click(
    await screen.findByRole('switch', { name: 'WhatsApp', checked: false }),
  )
  expect(
    await screen.findByRole('switch', { name: 'WhatsApp', checked: true }),
  ).toBeTruthy()
  expect(
    api.calls.find((c) => c.route === 'PUT /api/public/bookings/abc/whatsapp')
      ?.body,
  ).toEqual({ locale: 'en' })
})

// The button is there while the session loads, but only works once it has.
const confirmButton = async () => {
  const button = await screen.findByRole('button', {
    name: 'Confirm phone in Telegram',
  })
  await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false))
  return button
}

const LOGIN = 'POST /api/public/client-login'
const LOGIN_STATUS = 'GET /api/public/client-login'
const SIGN_OUT = 'DELETE /api/public/client-session'

test('without a session the phone is confirmed in Telegram, then one tap books; the name stays', async () => {
  const api: ReturnType<typeof fakeApi> = fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [LOGIN]: [201, { url: 'https://t.me/bot?start=abc' }],
    [LOGIN_STATUS]: (): [number, unknown] => {
      api.set(SESSION, [200, { phone: PHONE }])
      return [200, { status: 'confirmed' }]
    },
    [BOOK]: booked(HOURS_ANNA),
  })
  await toContacts(HOURS_ANNA)
  await screen.findByRole('heading', { name: 'Your details' })
  expect(screen.queryByRole('button', { name: 'Book' })).toBeNull()
  typeInto('Name', 'Ira')

  fireEvent.click(await confirmButton())
  expect(await screen.findByText(PHONE_SHOWN)).toBeTruthy()
  expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ira')

  fireEvent.click(screen.getByRole('button', { name: 'Book' }))
  await waitFor(() =>
    expect(api.calls.find((c) => c.route === BOOK)?.body).toEqual({
      staffId: HOURS_ANNA,
      startsAt: '2026-11-24T09:00:00.000Z',
      endsAt: '2026-11-24T10:00:00.000Z',
      name: 'Ira',
    }),
  )
})

test('«Cancel» while waiting for Telegram returns to the form with the name kept', async () => {
  fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [LOGIN]: [201, { url: 'https://t.me/bot?start=abc' }],
    [LOGIN_STATUS]: [200, { status: 'pending' }],
  })
  await toContacts(HOURS_ANNA)
  await screen.findByRole('heading', { name: 'Your details' })
  typeInto('Name', 'Ira')

  fireEvent.click(await confirmButton())
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))

  expect(
    await screen.findByRole('button', { name: 'Confirm phone in Telegram' }),
  ).toBeTruthy()
  expect(screen.queryByText('Waiting for confirmation…')).toBeNull()
  expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ira')
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Confirm phone in Telegram' }),
  )
})

test('a confirmed phone says so; "Not your number?" asks before signing out', async () => {
  const api: ReturnType<typeof fakeApi> = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)
  await screen.findByText(PHONE_SHOWN)
  expect(screen.getByText('Phone confirmed')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Not your number?' }))
  expect(
    await screen.findByRole('alertdialog', {
      name: 'Sign out of this number?',
    }),
  ).toBeTruthy()
  expect(api.calls.some((c) => c.route === SIGN_OUT)).toBe(false)

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(api.calls.some((c) => c.route === SIGN_OUT)).toBe(false)
  expect(screen.getByText(PHONE_SHOWN)).toBeTruthy()
})

test('"Not your number?" signs the client out and asks to confirm again', async () => {
  const api: ReturnType<typeof fakeApi> = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [SIGN_OUT]: (): [number, unknown] => {
      api.set(SESSION, [200, { phone: null }])
      return [204, undefined]
    },
  })
  await toContacts(HOURS_ANNA)
  await screen.findByText(PHONE_SHOWN)

  fireEvent.click(screen.getByRole('button', { name: 'Not your number?' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

  expect(
    await screen.findByRole('button', { name: 'Confirm phone in Telegram' }),
  ).toBeTruthy()
  expect(screen.queryByText(PHONE_SHOWN)).toBeNull()
  expect(screen.queryByRole('button', { name: 'Book' })).toBeNull()
})

test('a session that ran out meanwhile asks to confirm again instead of failing', async () => {
  const api: ReturnType<typeof fakeApi> = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [LOGIN]: [201, { url: 'https://t.me/bot?start=abc' }],
    [LOGIN_STATUS]: [200, { status: 'pending' }],
    [BOOK]: (): [number, unknown] => {
      api.set(SESSION, [200, { phone: null }])
      return [401, { statusCode: 401, code: 'clientSignIn' }]
    },
  })
  await toContacts(HOURS_ANNA)
  await screen.findByText(PHONE_SHOWN)
  typeInto('Name', 'Ira')
  fireEvent.click(screen.getByRole('button', { name: 'Book' }))

  expect(await screen.findByText('Waiting for confirmation…')).toBeTruthy()
  expect(screen.queryByText("Couldn't book. Try again.")).toBeNull()
  expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ira')
})

test('the done screen says which phone was booked', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [BOOK]: booked(HOURS_ANNA),
  })
  await toContacts(HOURS_ANNA)
  await fillAndBook()

  const footer = await screen.findByText('Booked on')
  expect(footer.textContent).toBe(`Booked on ${PHONE_SHOWN}`)
  // The number never breaks across lines.
  expect(footer.querySelector('span')?.className).toMatch(/nowrap/)
})

test('no free time in the whole window: it says to call, with the ways to', async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, phone: '+66811112222' }],
    [SLOTS]: [200, []],
  })
  renderApp('/book/judo')

  expect(await screen.findByText('Call to book:')).toBeTruthy()
  expect(screen.getByRole('link', { name: /Call/ }).getAttribute('href')).toBe(
    'tel:+66811112222',
  )
})

test('a master with no time while another has some: nothing about calling', async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, phone: '+66811112222' }],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  renderApp(`/book/judo?staff=${HOURS_BORIS}`)

  await masterField()
  expect(screen.queryByText('Call to book:')).toBeNull()
})

test('free time somewhere in the window: nothing about calling', async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, phone: '+66811112222' }],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  renderApp('/book/judo')

  await masterField()
  expect(screen.queryByText('Call to book:')).toBeNull()
})

test('after "Not your number?" the next confirmation starts a fresh login, not the old answer', async () => {
  const api: ReturnType<typeof fakeApi> = fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [LOGIN]: [201, { url: 'https://t.me/bot?start=abc' }],
    [LOGIN_STATUS]: (): [number, unknown] => {
      api.set(SESSION, [200, { phone: PHONE }])
      return [200, { status: 'confirmed' }]
    },
    [SIGN_OUT]: (): [number, unknown] => {
      api.set(SESSION, [200, { phone: null }])
      api.set(LOGIN_STATUS, [200, { status: 'pending' }])
      return [204, undefined]
    },
  })
  await toContacts(HOURS_ANNA)
  fireEvent.click(await confirmButton())
  await screen.findByText(PHONE_SHOWN)
  fireEvent.click(screen.getByRole('button', { name: 'Not your number?' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
  fireEvent.click(await confirmButton())

  expect(
    await screen.findByRole('link', { name: 'Open Telegram' }),
  ).toBeTruthy()
  expect(screen.queryByText(PHONE_SHOWN)).toBeNull()
  expect(api.calls.filter((c) => c.route === LOGIN).length).toBe(2)
})

test('the old number cannot be booked while "Not your number?" is on its way', async () => {
  const later = deferredAnswer()
  const api = fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [SIGN_OUT]: later.answer,
  })
  await toContacts(HOURS_ANNA)
  await screen.findByText(PHONE_SHOWN)
  typeInto('Name', 'Ira')
  fireEvent.click(screen.getByRole('button', { name: 'Not your number?' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

  await waitFor(() =>
    expect(api.calls.some((c) => c.route === SIGN_OUT)).toBe(true),
  )
  expect(
    screen.getByRole('button', { name: 'Book' }).hasAttribute('disabled'),
  ).toBe(true)
})

test('a failed sign-out says so and keeps the phone', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [SIGN_OUT]: [500, { statusCode: 500 }],
  })
  await toContacts(HOURS_ANNA)
  await screen.findByText(PHONE_SHOWN)
  fireEvent.click(screen.getByRole('button', { name: 'Not your number?' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

  expect(await screen.findByText("Couldn't sign out. Try again.")).toBeTruthy()
  expect(screen.getByText(PHONE_SHOWN)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Book' })).toBeTruthy()
})

test('Enter in the name without a session opens the confirmation and books nothing', async () => {
  const api = fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [LOGIN]: [201, { url: 'https://t.me/bot?start=abc' }],
    [LOGIN_STATUS]: [200, { status: 'pending' }],
  })
  await toContacts(HOURS_ANNA)
  await screen.findByRole('button', { name: 'Confirm phone in Telegram' })
  typeInto('Name', 'Ira')
  fireEvent.submit(screen.getByLabelText('Name').closest('form')!)

  expect(await screen.findByText('Waiting for confirmation…')).toBeTruthy()
  expect(api.calls.some((c) => c.route === BOOK)).toBe(false)
})

test('focus follows the client from the button they pressed', async () => {
  const api: ReturnType<typeof fakeApi> = fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
    [LOGIN]: [201, { url: 'https://t.me/bot?start=abc' }],
    [LOGIN_STATUS]: (): [number, unknown] => {
      api.set(SESSION, [200, { phone: PHONE }])
      return [200, { status: 'confirmed' }]
    },
    [SIGN_OUT]: (): [number, unknown] => {
      api.set(SESSION, [200, { phone: null }])
      return [204, undefined]
    },
  })
  await toContacts(HOURS_ANNA)
  fireEvent.click(await confirmButton())
  await screen.findByText(PHONE_SHOWN)
  await waitFor(() =>
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Book' }),
    ),
  )

  fireEvent.click(screen.getByRole('button', { name: 'Not your number?' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
  await waitFor(() =>
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Confirm phone in Telegram' }),
    ),
  )
})

test("the times window is no longer than the back's limit of 31 days", async () => {
  // The back answers 400 to a window over 31 days (to ≤ from + 30); a visitor may
  // book up to today + maxDaysAhead, the last day is left out of the window.
  const api = fakeApi({
    [BUSINESS]: [200, { ...business, maxDaysAhead: 31 }],
    'GET /api/public/businesses/judo/slots?from=2026-11-23&to=2026-12-23': [
      200,
      [slot(HOURS_ANNA)],
    ],
  })
  renderApp(`/book/judo?staff=${HOURS_ANNA}`)

  await masterField()
  expect(api.calls.map((c) => c.route)).toContain(
    'GET /api/public/businesses/judo/slots?from=2026-11-23&to=2026-12-23',
  )
})

test('before the phone is confirmed the step says why it is needed and offers a call', async () => {
  fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, { ...business, phone: '+66812345678' }],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)

  expect(await screen.findByText(/We need your phone to book you/)).toBeTruthy()
  expect(screen.getByText('No Telegram? Call:')).toBeTruthy()
  expect(screen.getByRole('link', { name: /Call/ })).toBeTruthy()
})

test('with a confirmed phone there is no phone hint, and no call offer', async () => {
  fakeApi({
    [BUSINESS]: [200, { ...business, phone: '+66812345678' }],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)

  await screen.findByText(PHONE_SHOWN)
  expect(screen.queryByText(/We need your phone/)).toBeNull()
  expect(screen.queryByText('No Telegram? Call:')).toBeNull()
})

test('a business with no phone or Telegram offers no call', async () => {
  fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)

  await screen.findByText(/We need your phone to book you/)
  expect(screen.queryByText('No Telegram? Call:')).toBeNull()
})

test('«Back» on the contacts step returns to the time step with the time kept', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)
  await screen.findByRole('heading', { name: 'Your details' })

  fireEvent.click(screen.getByRole('button', { name: 'Back' }))

  expect(
    await screen.findByRole('heading', { name: 'When and with whom' }),
  ).toBeTruthy()
  const time = await screen.findByRole('radio', { name: '10:00' })
  expect(time.getAttribute('aria-checked')).toBe('true')
})

test('«Back» on a contacts step opened by its address leaves it too', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  const key = `${HOURS_ANNA}|2026-11-24T09:00:00.000Z|2026-11-24T10:00:00.000Z||`
  renderApp(
    `/book/judo?staff=${HOURS_ANNA}&day=2026-11-24&slot=${encodeURIComponent(key)}&contacts=true`,
  )

  fireEvent.click(await screen.findByRole('button', { name: 'Back' }))

  expect(
    await screen.findByRole('heading', { name: 'When and with whom' }),
  ).toBeTruthy()
  // Nothing to go back to, and the chosen time is still chosen.
  const time = await screen.findByRole('radio', { name: '10:00' })
  expect(time.getAttribute('aria-checked')).toBe('true')
})

test('choosing a day or a time does not scroll the page to the top', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  renderApp(`/book/judo?staff=${HOURS_ANNA}`)
  const time = await screen.findByRole('radio', { name: '10:00' })
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

  fireEvent.click(time)
  await waitFor(() =>
    expect(
      screen.getByRole('radio', { name: '10:00' }).getAttribute('aria-checked'),
    ).toBe('true'),
  )

  expect(scrollTo).not.toHaveBeenCalled()
})

test('the call offer is the business phone alone: a Telegram-only business offers none, and a business with both offers no Telegram', async () => {
  fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [200, { ...business, telegramUsername: 'judo_kids' }],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)
  await screen.findByText(/We need your phone to book you/)
  expect(screen.queryByText('No Telegram? Call:')).toBeNull()
  expect(screen.queryByRole('link', { name: /Telegram/ })).toBeNull()
  cleanup()

  fakeApi({
    [SESSION]: [200, { phone: null }],
    [BUSINESS]: [
      200,
      { ...business, phone: '+66812345678', telegramUsername: 'judo_kids' },
    ],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)
  await screen.findByText('No Telegram? Call:')
  expect(screen.getByRole('link', { name: /Call/ })).toBeTruthy()
  expect(screen.queryByRole('link', { name: /Message on Telegram/ })).toBeNull()
})

test('while the session is loading the phone hint and the call offer are not shown', async () => {
  const later = deferredAnswer()
  fakeApi({
    [SESSION]: later.answer,
    [BUSINESS]: [200, { ...business, phone: '+66812345678' }],
    [SLOTS]: [200, [slot(HOURS_ANNA)]],
  })
  await toContacts(HOURS_ANNA)
  await screen.findByRole('heading', { name: 'Your details' })

  expect(screen.queryByText(/We need your phone/)).toBeNull()
  expect(screen.queryByText('No Telegram? Call:')).toBeNull()

  later.send([200, { phone: PHONE }])
  await screen.findByText(PHONE_SHOWN)
  expect(screen.queryByText(/We need your phone/)).toBeNull()
})

test('choosing another master does not scroll the page to the top either', async () => {
  fakeApi({
    [BUSINESS]: [200, business],
    [SLOTS]: [200, [slot(HOURS_ANNA), slot(HOURS_BORIS)]],
  })
  renderApp(`/book/judo?staff=${HOURS_ANNA}`)
  await screen.findByRole('radio', { name: '10:00' })
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

  await pickMaster(/Boris/)
  await waitFor(() =>
    expect(
      (screen.getByRole('combobox', { name: 'Master' }) as HTMLInputElement)
        .value,
    ).toBe('Boris'),
  )

  expect(scrollTo).not.toHaveBeenCalled()
})
