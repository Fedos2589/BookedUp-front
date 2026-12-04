// @vitest-environment happy-dom
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import '@/i18n'
import {
  getPublicBookingControllerBusinessQueryOptions,
  getPublicBookingControllerManagedQueryOptions,
} from '@/api/public-booking/public-booking'
import { fakeApi } from '@/test/fakeApi'
import { NotifyMe } from './NotifyMe'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const ALL = { telegram: true, whatsapp: true, push: false, email: false }
const OFF = { telegram: false, whatsapp: false, push: [], email: null }
const TELEGRAM = 'POST /api/public/bookings/tok/telegram-link'
const TELEGRAM_OFF = '/api/public/bookings/tok/telegram'
const WHATSAPP = '/api/public/bookings/tok/whatsapp'
const MANAGED = 'GET /api/public/bookings/tok'

function show(over: Partial<React.ComponentProps<typeof NotifyMe>> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NotifyMe
        slug="judo"
        token="tok"
        channels={ALL}
        notifications={OFF}
        pushKey={null}
        phone="+7 *** ***-12-34"
        {...over}
      />
    </QueryClientProvider>,
  )
  return queryClient
}

test('shows a row only for the channels the business has on', () => {
  show({ channels: { ...ALL, whatsapp: false } })
  expect(
    screen.getByRole('switch', { name: 'Telegram', checked: false }),
  ).toBeTruthy()
  expect(screen.queryByText(/WhatsApp/)).toBeNull()
})

test('Telegram: asks for the link and offers it as a link to tap', async () => {
  const api = fakeApi({
    [TELEGRAM]: [201, { url: 'https://t.me/bot?start=abc' }],
    [MANAGED]: [200, {}],
  })
  show()
  fireEvent.click(
    screen.getByRole('switch', { name: 'Telegram', checked: false }),
  )
  const link = await screen.findByRole('link', { name: 'Open Telegram' })
  expect(link.getAttribute('href')).toBe('https://t.me/bot?start=abc')
  expect(link.getAttribute('target')).toBe('_blank')
  expect(api.calls.find((c) => c.route === TELEGRAM)?.body).toEqual({
    locale: 'en',
  })
})

test('a turn-on asks for the booking again, so the row can switch', async () => {
  const api = fakeApi({ [`PUT ${WHATSAPP}`]: [204], [MANAGED]: [200, {}] })
  const queryClient = show()
  await queryClient.prefetchQuery(
    getPublicBookingControllerManagedQueryOptions('tok'),
  )
  api.calls.length = 0
  fireEvent.click(screen.getByRole('switch', { name: /WhatsApp to/ }))
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === MANAGED)).toBe(true),
  )
})

test('a failure other than 409 and channelOff is said under the block', async () => {
  fakeApi({ [`PUT ${WHATSAPP}`]: [500], [MANAGED]: [200, {}] })
  show()
  fireEvent.click(screen.getByRole('switch', { name: /WhatsApp to/ }))
  expect(
    await screen.findByText("Couldn't change this. Try again."),
  ).toBeTruthy()
})

test('a 404 that is not channelOff is a failure, not a vanished channel', async () => {
  const api = fakeApi({
    [`PUT ${WHATSAPP}`]: [404, { code: 'notFound' }],
    [MANAGED]: [200, {}],
  })
  show()
  fireEvent.click(screen.getByRole('switch', { name: /WhatsApp to/ }))
  expect(
    await screen.findByText("Couldn't change this. Try again."),
  ).toBeTruthy()
  expect(
    api.calls.some((c) => c.route === 'GET /api/public/businesses/judo'),
  ).toBe(false)
})

test('WhatsApp: turning on sends PUT with the locale', async () => {
  const api = fakeApi({ [`PUT ${WHATSAPP}`]: [204], [MANAGED]: [200, {}] })
  show()
  fireEvent.click(screen.getByRole('switch', { name: /WhatsApp to \+7/ }))
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === `PUT ${WHATSAPP}`)).toBe(true),
  )
  expect(api.calls.find((c) => c.route === `PUT ${WHATSAPP}`)?.body).toEqual({
    locale: 'en',
  })
})

test('Telegram: the switch waits for the bot, Cancel puts it back off', async () => {
  fakeApi({
    [TELEGRAM]: [201, { url: 'https://t.me/bot?start=abc' }],
    [MANAGED]: [200, {}],
  })
  show()
  fireEvent.click(
    screen.getByRole('switch', { name: 'Telegram', checked: false }),
  )
  await screen.findByRole('link', { name: 'Open Telegram' })
  expect(
    screen.getByRole('switch', { name: 'Telegram' }).getAttribute('aria-busy'),
  ).toBe('true')

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  await waitFor(() =>
    expect(screen.queryByRole('link', { name: 'Open Telegram' })).toBeNull(),
  )
  expect(
    screen
      .getByRole('switch', { name: 'Telegram', checked: false })
      .getAttribute('aria-busy'),
  ).toBeNull()
})

test('Telegram: turning off sends DELETE, the row shows off without the spent link', async () => {
  let on = false
  const api = fakeApi({
    [TELEGRAM]: () => [201, { url: 'https://t.me/bot?start=abc' }],
    [`DELETE ${TELEGRAM_OFF}`]: () => {
      on = false
      return [204]
    },
    [MANAGED]: () => [200, { notifications: { ...OFF, telegram: on } }],
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <WithBooking />
    </QueryClientProvider>,
  )
  fireEvent.click(
    screen.getByRole('switch', { name: 'Telegram', checked: false }),
  )
  await screen.findByRole('link', { name: 'Open Telegram' })
  // The bot connected; coming back to the tab asks for the booking.
  on = true
  await queryClient.fetchQuery({
    ...getPublicBookingControllerManagedQueryOptions('tok'),
    staleTime: 0,
  })

  fireEvent.click(await screen.findByRole('switch', { checked: true }))
  expect(
    await screen.findByRole('switch', { name: 'Telegram', checked: false }),
  ).toBeTruthy()
  expect(api.calls.some((c) => c.route === `DELETE ${TELEGRAM_OFF}`)).toBe(true)
  // Its start token is spent: the old link is never offered again.
  expect(screen.queryByRole('link', { name: 'Open Telegram' })).toBeNull()
})

// The booking is read like the parent does: the row follows its answers.
function WithBooking({ channels = ALL }: { channels?: typeof ALL }) {
  const booking = useQuery({
    ...getPublicBookingControllerManagedQueryOptions('tok'),
    enabled: false,
  })
  const notifications =
    (booking.data as { notifications?: typeof OFF } | undefined)
      ?.notifications ?? OFF
  return (
    <NotifyMe
      slug="judo"
      token="tok"
      channels={channels}
      notifications={notifications}
      pushKey={null}
      phone="+7 *** ***-12-34"
    />
  )
}

test('WhatsApp: the row shows on after turning on and off again after turning off', async () => {
  let on = false
  fakeApi({
    [`PUT ${WHATSAPP}`]: () => {
      on = true
      return [204]
    },
    [`DELETE ${WHATSAPP}`]: () => {
      on = false
      return [204]
    },
    [MANAGED]: () => [200, { notifications: { ...OFF, whatsapp: on } }],
  })
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <WithBooking />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('switch', { name: /WhatsApp to/ }))
  fireEvent.click(await screen.findByRole('switch', { checked: true }))
  expect(
    await screen.findByRole('switch', { name: /WhatsApp to/, checked: false }),
  ).toBeTruthy()
})

test('on: no «On» text, the switch says it, and turning off sends DELETE', async () => {
  const api = fakeApi({
    [`DELETE ${WHATSAPP}`]: [204],
    [MANAGED]: [200, {}],
  })
  show({ notifications: { ...OFF, whatsapp: true } })
  expect(screen.queryByText('On')).toBeNull()
  fireEvent.click(screen.getByRole('switch', { checked: true }))
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === `DELETE ${WHATSAPP}`)).toBe(true),
  )
})

test('409 says the booking can not change any more', async () => {
  fakeApi({
    [`PUT ${WHATSAPP}`]: [409, { code: 'locked' }],
    [MANAGED]: [200, {}],
  })
  show()
  fireEvent.click(screen.getByRole('switch', { name: /WhatsApp to/ }))
  expect(
    await screen.findByText("This booking can't change any more."),
  ).toBeTruthy()
  expect(screen.queryByRole('switch', { name: /WhatsApp to/ })).toBeNull()
})

test('404 channelOff asks for the business again, so its channels are fresh', async () => {
  const api = fakeApi({
    [`PUT ${WHATSAPP}`]: [404, { code: 'channelOff' }],
    [MANAGED]: [200, {}],
    'GET /api/public/businesses/judo': [200, {}],
  })
  const queryClient = show()
  await queryClient.prefetchQuery(
    getPublicBookingControllerBusinessQueryOptions('judo'),
  )
  api.calls.length = 0
  fireEvent.click(screen.getByRole('switch', { name: /WhatsApp to/ }))
  await waitFor(() =>
    expect(
      api.calls.some((c) => c.route === 'GET /api/public/businesses/judo'),
    ).toBe(true),
  )
})

// Push and email (the page's side of push is mocked at its module).
const push = vi.hoisted(() => ({
  pushSupport: vi.fn(() => 'yes'),
  subscribe: vi.fn(),
  currentEndpoint: vi.fn(),
  unsubscribe: vi.fn(),
  PushDeniedError: class PushDeniedError extends Error {},
  PushDismissedError: class PushDismissedError extends Error {},
}))
vi.mock('@/pwa/push', () => push)

const PUSH = '/api/public/bookings/tok/push'
const EMAIL = '/api/public/bookings/tok/email'
const SUB = { endpoint: 'https://push/me', keys: { p256dh: 'p', auth: 'a' } }
const WITH_PUSH = { ...ALL, push: true, email: true }

function showPush(over: Partial<React.ComponentProps<typeof NotifyMe>> = {}) {
  return show({
    channels: WITH_PUSH,
    pushKey: 'KEY',
    ...over,
  })
}

beforeEach(() => {
  push.pushSupport.mockReturnValue('yes')
  push.currentEndpoint.mockResolvedValue(null)
  push.subscribe.mockResolvedValue(SUB)
  push.unsubscribe.mockResolvedValue(undefined)
})

test('push: a browser that can shows the button', async () => {
  showPush()
  expect(
    await screen.findByRole('switch', {
      name: 'Notifications on this device',
      checked: false,
    }),
  ).toBeTruthy()
})

test('push: no PushManager shows nothing, an iOS tab says to install first', async () => {
  push.pushSupport.mockReturnValue('no')
  showPush()
  await screen.findByRole('switch', { name: 'Email', checked: false })
  expect(screen.queryByText(/this device/)).toBeNull()
  cleanup()
  push.pushSupport.mockReturnValue('installFirst')
  showPush()
  expect(
    screen.getByText('Add this page to your home screen to get notifications'),
  ).toBeTruthy()
  expect(screen.queryByRole('button', { name: /this device/ })).toBeNull()
})

test('only push on, and it cannot show: no empty block', () => {
  const only = { telegram: false, whatsapp: false, push: true, email: false }
  showPush({ channels: only, pushKey: null })
  expect(screen.queryByText('Get a reminder')).toBeNull()
  cleanup()
  push.pushSupport.mockReturnValue('no')
  showPush({ channels: only })
  expect(screen.queryByText('Get a reminder')).toBeNull()
})

test('push: no key from the back shows no push row', () => {
  showPush({ pushKey: null })
  expect(screen.queryByText(/this device/)).toBeNull()
})

test('push: turning on subscribes with the key and sends the subscription', async () => {
  const api = fakeApi({ [`PUT ${PUSH}`]: [204], [MANAGED]: [200, {}] })
  showPush()
  fireEvent.click(
    await screen.findByRole('switch', {
      name: 'Notifications on this device',
      checked: false,
    }),
  )
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === `PUT ${PUSH}`)).toBe(true),
  )
  expect(push.subscribe).toHaveBeenCalledWith('KEY')
  expect(api.calls.find((c) => c.route === `PUT ${PUSH}`)?.body).toEqual({
    subscription: SUB,
    locale: 'en',
  })
})

test("push: on when this device is among the booking endpoints; off deletes the booking's row and keeps the subscription", async () => {
  push.currentEndpoint.mockResolvedValue(SUB.endpoint)
  const api = fakeApi({ [`DELETE ${PUSH}`]: [204], [MANAGED]: [200, {}] })
  showPush({ notifications: { ...OFF, push: [SUB.endpoint] } })
  fireEvent.click(await screen.findByRole('switch', { checked: true }))
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === `DELETE ${PUSH}`)).toBe(true),
  )
  expect(api.calls.find((c) => c.route === `DELETE ${PUSH}`)?.body).toEqual({
    endpoint: SUB.endpoint,
  })
  expect(push.unsubscribe).not.toHaveBeenCalled()
})

test('push: another device on the booking does not make this one on', async () => {
  push.currentEndpoint.mockResolvedValue('https://push/other-browser')
  showPush({ notifications: { ...OFF, push: [SUB.endpoint] } })
  expect(
    await screen.findByRole('switch', {
      name: 'Notifications on this device',
      checked: false,
    }),
  ).toBeTruthy()
})

test('push: a denied permission says so and leaves no request', async () => {
  push.subscribe.mockRejectedValue(new push.PushDeniedError())
  const api = fakeApi({ [`PUT ${PUSH}`]: [204], [MANAGED]: [200, {}] })
  showPush()
  fireEvent.click(
    await screen.findByRole('switch', {
      name: 'Notifications on this device',
      checked: false,
    }),
  )
  expect(
    await screen.findByText(
      'Notifications are blocked in the browser settings',
    ),
  ).toBeTruthy()
  expect(api.calls.some((c) => c.route === `PUT ${PUSH}`)).toBe(false)
})

test('push: the switch waits for the permission prompt, a refusal puts it back off', async () => {
  let refuse: (error: Error) => void = () => {}
  push.subscribe.mockReturnValue(
    new Promise((_, reject) => {
      refuse = reject
    }),
  )
  fakeApi({ [MANAGED]: [200, {}] })
  showPush()
  const name = 'Notifications on this device'
  fireEvent.click(await screen.findByRole('switch', { name, checked: false }))
  await waitFor(() =>
    expect(screen.getByRole('switch', { name }).getAttribute('aria-busy')).toBe(
      'true',
    ),
  )

  refuse(new push.PushDeniedError())
  await screen.findByText('Notifications are blocked in the browser settings')
  expect(
    screen
      .getByRole('switch', { name, checked: false })
      .getAttribute('aria-busy'),
  ).toBeNull()
})

test('email: the button opens a field, saving sends the address', async () => {
  const api = fakeApi({ [`PUT ${EMAIL}`]: [204], [MANAGED]: [200, {}] })
  showPush()
  fireEvent.click(
    await screen.findByRole('switch', { name: 'Email', checked: false }),
  )
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'ann@example.com' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === `PUT ${EMAIL}`)).toBe(true),
  )
  expect(api.calls.find((c) => c.route === `PUT ${EMAIL}`)?.body).toEqual({
    email: 'ann@example.com',
    locale: 'en',
  })
})

test('email: the switch waits while the field is open, Cancel returns it to off', async () => {
  fakeApi({ [MANAGED]: [200, {}] })
  showPush()
  const row = await screen.findByRole('switch', {
    name: 'Email',
    checked: false,
  })
  expect(row.getAttribute('aria-busy')).toBeNull()

  fireEvent.click(row)
  expect(
    screen
      .getByRole('switch', { name: 'Email', checked: false })
      .getAttribute('aria-busy'),
  ).toBe('true')

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('textbox', { name: 'Email' })).toBeNull()
  expect(
    screen
      .getByRole('switch', { name: 'Email', checked: false })
      .getAttribute('aria-busy'),
  ).toBeNull()
})

const WITH_EMAIL = { ...ALL, email: true }

test('email: Save keeps the switch waiting until the booking says it is on', async () => {
  let release: () => void = () => {}
  let saved = false
  fakeApi({
    [`PUT ${EMAIL}`]: () => {
      saved = true
      return [204]
    },
    [MANAGED]: () =>
      new Promise((resolve) => {
        release = () =>
          resolve([
            200,
            {
              notifications: {
                ...OFF,
                email: saved ? 'a***@example.com' : null,
              },
            },
          ])
      }),
  })
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <WithBooking channels={WITH_EMAIL} />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('switch', { name: 'Email' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'ann@example.com' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  // Saved, the booking is being read again: still waiting, never «off».
  await waitFor(() => expect(saved).toBe(true))
  await waitFor(() => expect(release).not.toBe(undefined))
  expect(
    screen.getByRole('switch', { name: 'Email' }).getAttribute('aria-busy'),
  ).toBe('true')

  release()
  expect(
    await screen.findByRole('switch', { name: 'Email', checked: true }),
  ).toBeTruthy()
})

test('email: the booking turning out to have an address ends the wait, the field open or not', async () => {
  let saved = false
  fakeApi({
    [MANAGED]: () => [
      200,
      { notifications: { ...OFF, email: saved ? 'a***@example.com' : null } },
    ],
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <WithBooking channels={WITH_EMAIL} />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('switch', { name: 'Email' }))
  expect(screen.getByRole('textbox', { name: 'Email' })).toBeTruthy()

  // Saved in another tab; this one reads the booking again.
  saved = true
  await queryClient.fetchQuery({
    ...getPublicBookingControllerManagedQueryOptions('tok'),
    staleTime: 0,
  })
  const row = await screen.findByRole('switch', {
    name: 'Email',
    checked: true,
  })
  expect(row.getAttribute('aria-busy')).toBeNull()
})

test('email: Cancel gives the focus back to the switch', async () => {
  fakeApi({ [MANAGED]: [200, {}] })
  showPush()
  fireEvent.click(await screen.findByRole('switch', { name: 'Email' }))
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(document.activeElement).toBe(
    screen.getByRole('switch', { name: 'Email' }),
  )
})

test('Telegram: Cancel gives the focus back to the switch, and the bot connecting later is still noticed', async () => {
  let on = false
  fakeApi({
    [TELEGRAM]: [201, { url: 'https://t.me/bot?start=abc' }],
    [MANAGED]: () => [200, { notifications: { ...OFF, telegram: on } }],
  })
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <WithBooking />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('switch', { name: 'Telegram' }))
  await screen.findByRole('link', { name: 'Open Telegram' })
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  await waitFor(() =>
    expect(screen.queryByRole('link', { name: 'Open Telegram' })).toBeNull(),
  )
  expect(document.activeElement).toBe(
    screen.getByRole('switch', { name: 'Telegram' }),
  )

  // The bot was started from the tab that was already open; coming back
  // to this one reads the booking again.
  on = true
  Object.defineProperty(document, 'visibilityState', {
    value: 'visible',
    configurable: true,
  })
  document.dispatchEvent(new Event('visibilitychange'))
  expect(
    await screen.findByRole('switch', { name: 'Telegram', checked: true }),
  ).toBeTruthy()
})

test('email: on shows the masked address and turning off sends DELETE', async () => {
  const api = fakeApi({ [`DELETE ${EMAIL}`]: [204], [MANAGED]: [200, {}] })
  showPush({ notifications: { ...OFF, email: 'a***@example.com' } })
  expect(await screen.findByText('a***@example.com')).toBeTruthy()
  expect(
    screen.getByRole('switch', { name: 'Email', checked: true }),
  ).toBeTruthy()
  fireEvent.click(screen.getByRole('switch', { checked: true }))
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === `DELETE ${EMAIL}`)).toBe(true),
  )
})

test('email: a bad address is refused on the page, a 400 shows the field error', async () => {
  const api = fakeApi({
    [`PUT ${EMAIL}`]: [400, { message: ['email must be an email'] }],
    [MANAGED]: [200, {}],
  })
  showPush()
  fireEvent.click(
    await screen.findByRole('switch', { name: 'Email', checked: false }),
  )
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'nope' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText('Enter a valid email')).toBeTruthy()
  expect(api.calls.some((c) => c.route === `PUT ${EMAIL}`)).toBe(false)
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'ann@example.com' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() =>
    expect(api.calls.some((c) => c.route === `PUT ${EMAIL}`)).toBe(true),
  )
  expect(await screen.findByText('Enter a valid email')).toBeTruthy()
})
