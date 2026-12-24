// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const initializePaddle = vi.hoisted(() => vi.fn())
vi.mock('@paddle/paddle-js', () => ({ initializePaddle }))

import { resetPaddle } from '@/billing/paddle'
import { account, billing, deferredAnswer, fakeApi } from '@/test/fakeApi'
import { hasUnsavedInput } from '@/pwa/unsavedInput'
import { renderApp } from '@/test/renderApp'

const business = account.businesses[0].id
const route = `GET /api/businesses/${business}/billing`
const planRoute = `PUT /api/businesses/${business}/billing/plan`
const portalRoute = `POST /api/businesses/${business}/billing/portal`
const plans = [
  ['STARTER', 'MONTH', 1],
  ['PRO', 'MONTH', 5],
  ['ADVANCED', 'MONTH', null],
  ['STARTER', 'YEAR', 1],
  ['PRO', 'YEAR', 5],
  ['ADVANCED', 'YEAR', null],
].map(([plan, interval, staffLimit]) => ({
  plan,
  interval,
  staffLimit,
  priceId: `pri_${plan}_${interval}`,
}))
const subscription = (plan: string, cancelAt: string | null = null) => ({
  plan,
  interval: 'MONTH',
  status: 'ACTIVE',
  currentPeriodEndsAt: '2027-02-12T10:00:00.000Z',
  cancelAt,
})
// On Pro with three masters.
const onPro = (over = {}) => ({
  ...billing,
  state: 'active',
  staffLimit: 5,
  staffCount: 3,
  subscription: subscription('PRO'),
  paddle: { environment: 'sandbox', clientToken: 'test_abc' },
  plans,
  ...over,
})
const priceOf = (priceId: string) => `$${priceId.length}.${priceId.slice(4, 6)}`

beforeEach(() => {
  initializePaddle.mockReset()
  resetPaddle()
  initializePaddle.mockResolvedValue({
    Initialized: true,
    PricePreview: async ({ items }: { items: { priceId: string }[] }) => ({
      data: {
        currencyCode: 'USD',
        details: {
          lineItems: items.map(({ priceId }) => ({
            price: { id: priceId },
            formattedTotals: { total: priceOf(priceId) },
            unitTotals: { total: '100' },
          })),
        },
      },
    }),
  })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const cardOf = async (name: string) =>
  (await screen.findByRole('heading', { name })).closest('li')!

test('the current plan is marked, the others offer a switch', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, onPro()] })
  renderApp('/billing')

  const pro = await cardOf('Pro')
  expect(within(pro).getByText('Your plan')).toBeTruthy()
  expect(within(pro).queryByRole('button')).toBeNull()
  expect(pro.getAttribute('aria-current')).toBe('true')
  expect((await cardOf('Starter')).getAttribute('aria-current')).toBeNull()
  for (const name of ['Starter', 'Advanced'])
    expect(
      within(await cardOf(name)).getByRole('button', {
        name: `Switch to ${name}`,
      }),
    ).toBeTruthy()
})

test('a downgrade asks first, warns about the masters, and waits for the new plan', async () => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  })
  let plan = 'PRO'
  const api = fakeApi({
    'GET /api/me': [200, account],
    [route]: () => [200, onPro({ subscription: subscription(plan) })],
    [planRoute]: [204],
  })
  renderApp('/billing')

  fireEvent.click(
    within(await cardOf('Starter')).getByRole('button', {
      name: 'Switch to Starter',
    }),
  )
  const dialog = await screen.findByRole('alertdialog', {
    name: 'Switch to Starter?',
  })
  expect(
    within(dialog).getByText(`${priceOf('pri_STARTER_MONTH')} per month`),
  ).toBeTruthy()
  expect(within(dialog).getByText(/unused days/)).toBeTruthy()
  expect(
    within(dialog).getByText(
      'You have 3 masters, the plan allows 1. The existing ones stay, but you can’t add new ones.',
    ),
  ).toBeTruthy()
  // Nothing is sent until it is confirmed.
  expect(api.calls.some((call) => call.route === planRoute)).toBe(false)

  fireEvent.click(within(dialog).getByRole('button', { name: 'Switch' }))
  await waitFor(() =>
    expect(api.calls.find((call) => call.route === planRoute)?.body).toEqual({
      plan: 'STARTER',
      interval: 'MONTH',
    }),
  )

  // The request is out: the dialog is done, the page waits for the webhook.
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(await screen.findByText(/Switching the plan/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: /^Switch to / })).toBeNull()

  await vi.advanceTimersByTimeAsync(3100)
  expect(screen.getByText(/Switching the plan/)).toBeTruthy()

  plan = 'STARTER'
  await vi.advanceTimersByTimeAsync(3100)
  await waitFor(() =>
    expect(screen.queryByText(/Switching the plan/)).toBeNull(),
  )
  expect(within(await cardOf('Starter')).getByText('Your plan')).toBeTruthy()
})

test('a failed read while waiting is not a failed switch', async () => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  })
  let plan = 'PRO'
  let reads = 0
  fakeApi({
    'GET /api/me': [200, account],
    [route]: () =>
      ++reads > 1 && plan === 'PRO'
        ? [429, {}]
        : [200, onPro({ subscription: subscription(plan) })],
    [planRoute]: [204],
  })
  renderApp('/billing')

  fireEvent.click(
    within(await cardOf('Advanced')).getByRole('button', {
      name: 'Switch to Advanced',
    }),
  )
  fireEvent.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Switch',
    }),
  )
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  await vi.advanceTimersByTimeAsync(3100)
  expect(screen.queryByText(/Couldn’t switch/)).toBeNull()

  plan = 'ADVANCED'
  await vi.advanceTimersByTimeAsync(3100)
  expect(within(await cardOf('Advanced')).getByText('Your plan')).toBeTruthy()
})

test('a minute without the new plan says it is still changing', async () => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  })
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [planRoute]: [204],
  })
  renderApp('/billing')

  fireEvent.click(
    within(await cardOf('Advanced')).getByRole('button', {
      name: 'Switch to Advanced',
    }),
  )
  fireEvent.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Switch',
    }),
  )
  await vi.advanceTimersByTimeAsync(60_100)

  expect(
    await screen.findByText('The plan is still changing — check back later.'),
  ).toBeTruthy()
})

test('the dialog cannot be dismissed while its request is on the way', async () => {
  const later = deferredAnswer()
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [planRoute]: later.answer,
  })
  renderApp('/billing')

  fireEvent.click(
    within(await cardOf('Advanced')).getByRole('button', {
      name: 'Switch to Advanced',
    }),
  )
  const dialog = await screen.findByRole('alertdialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Switch' }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))

  expect(screen.getByRole('alertdialog')).toBeTruthy()
  later.send([204])
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})

test.each([
  ['a scheduled cancel', { cancelAt: '2027-03-12T10:00:00.000Z' }, 'ACTIVE'],
  ['a failed payment', {}, 'PAST_DUE'],
])(
  'with %s there is no «Switch», only the way to put it right',
  async (_, over, status) => {
    fakeApi({
      'GET /api/me': [200, account],
      [route]: [
        200,
        onPro({ subscription: { ...subscription('PRO'), status, ...over } }),
      ],
    })
    renderApp('/billing')

    expect(
      await screen.findByText(/first put the payment in order/),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Switch to / })).toBeNull()
    expect(screen.getByRole('button', { name: 'Manage payment' })).toBeTruthy()
  },
)

test('a yearly subscription opens on the yearly plans, with its own marked', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [
      200,
      onPro({ subscription: { ...subscription('PRO'), interval: 'YEAR' } }),
    ],
  })
  renderApp('/billing')

  expect(within(await cardOf('Pro')).getByText('Your plan')).toBeTruthy()
  expect(
    screen.getByRole('tab', { name: 'Yearly', selected: true }),
  ).toBeTruthy()
})

test('an upgrade has no warning about masters', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, onPro()] })
  renderApp('/billing')

  fireEvent.click(
    within(await cardOf('Advanced')).getByRole('button', {
      name: 'Switch to Advanced',
    }),
  )
  const dialog = await screen.findByRole('alertdialog')
  expect(within(dialog).queryByText(/the plan allows/)).toBeNull()
})

test('a switch the back refuses says so and stays open', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [planRoute]: [409, { code: 'conflict' }],
  })
  renderApp('/billing')

  fireEvent.click(
    within(await cardOf('Advanced')).getByRole('button', {
      name: 'Switch to Advanced',
    }),
  )
  fireEvent.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Switch',
    }),
  )

  expect(await screen.findByText(/The plan can’t be changed now/)).toBeTruthy()
  expect(screen.getByRole('alertdialog')).toBeTruthy()
})

test('«Manage payment» opens the portal the back returns in a new tab, bookedup stays', async () => {
  const assign = vi.fn()
  vi.stubGlobal('location', { ...window.location, assign })
  const tab = { location: { href: '' }, opener: window, close: vi.fn() }
  const open = vi.fn(() => tab)
  vi.stubGlobal('open', open)
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [portalRoute]: [201, { url: 'https://portal.example/login' }],
  })
  renderApp('/billing')

  // The summary and the portal are one block, with no hint about the email.
  const summary = await screen.findByRole('region', { name: 'Plan Pro' })
  expect(screen.queryByText(/Sign in with the email/)).toBeNull()
  fireEvent.click(
    within(summary).getByRole('button', { name: 'Manage payment' }),
  )

  // The tab is opened by the click itself (a later one would be blocked).
  expect(open).toHaveBeenCalledWith('', '_blank')
  await waitFor(() =>
    expect(tab.location.href).toBe('https://portal.example/login'),
  )
  expect(tab.opener).toBeNull()
  expect(assign).not.toHaveBeenCalled()
})

test('a refused portal closes the empty tab and says so', async () => {
  const tab = { location: { href: '' }, opener: window, close: vi.fn() }
  vi.stubGlobal(
    'open',
    vi.fn(() => tab),
  )
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [portalRoute]: [500, { message: 'no' }],
  })
  renderApp('/billing')

  fireEvent.click(await screen.findByRole('button', { name: 'Manage payment' }))

  expect(
    await screen.findByText('Couldn’t open the payment settings. Try again.'),
  ).toBeTruthy()
  expect(tab.close).toHaveBeenCalled()
})

test('when the browser blocks the new tab, the portal opens in this one', async () => {
  const assign = vi.fn()
  vi.stubGlobal('location', { ...window.location, assign })
  vi.stubGlobal(
    'open',
    vi.fn(() => null),
  )
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [portalRoute]: [201, { url: 'https://portal.example/login' }],
  })
  renderApp('/billing')

  fireEvent.click(await screen.findByRole('button', { name: 'Manage payment' }))

  await waitFor(() =>
    expect(assign).toHaveBeenCalledWith('https://portal.example/login'),
  )
})

test('«Cancel subscription» sits below the plans, asks, then opens the portal in a new tab', async () => {
  const tab = { location: { href: '' }, opener: window, close: vi.fn() }
  vi.stubGlobal(
    'open',
    vi.fn(() => tab),
  )
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [portalRoute]: [201, { url: 'https://portal.example/login' }],
  })
  renderApp('/billing')

  const cancel = await screen.findByRole('button', {
    name: 'Cancel subscription',
  })
  const plansTitle = screen.getByRole('heading', { name: 'Plans' })
  expect(
    plansTitle.compareDocumentPosition(cancel) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()

  fireEvent.click(cancel)
  const dialog = await screen.findByRole('alertdialog')
  expect(within(dialog).getByText(/February 12, 2027/)).toBeTruthy()
  expect(tab.location.href).toBe('')
  // «Cancel» of the kit would read as cancelling the subscription.
  expect(within(dialog).queryByRole('button', { name: 'Cancel' })).toBeNull()
  expect(
    within(dialog).getByRole('button', { name: 'Keep subscription' }),
  ).toBeTruthy()
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Go to cancellation' }),
  )

  await waitFor(() =>
    expect(tab.location.href).toBe('https://portal.example/login'),
  )
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})

test('no «Cancel subscription» once it is cancelled, or without a subscription', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [
      200,
      onPro({ subscription: subscription('PRO', '2027-03-12T10:00:00.000Z') }),
    ],
  })
  renderApp('/billing')
  await screen.findByText(/Subscription ends on/)
  expect(
    screen.queryByRole('button', { name: 'Cancel subscription' }),
  ).toBeNull()
  cleanup()

  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro({ state: 'trial', subscription: null })],
  })
  renderApp('/billing')
  await screen.findByText('Free trial')
  expect(
    screen.queryByRole('button', { name: 'Cancel subscription' }),
  ).toBeNull()
})

test('the same plan on the other period offers to change how it is paid, by name', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [
      200,
      onPro({ subscription: { ...subscription('PRO'), interval: 'YEAR' } }),
    ],
  })
  renderApp('/billing')

  await cardOf('Pro')
  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))
  const pro = await cardOf('Pro')
  expect(within(pro).queryByText('Your plan')).toBeNull()
  // Other plans still name the plan.
  expect(
    within(await cardOf('Starter')).getByRole('button', {
      name: 'Switch to Starter',
    }),
  ).toBeTruthy()
  fireEvent.click(within(pro).getByRole('button', { name: 'Pay monthly' }))
  const dialog = await screen.findByRole('alertdialog')
  expect(within(dialog).getByText('Pay Pro monthly?')).toBeTruthy()
})

test('a payment that failed gets no promise that everything works', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro({ state: 'pastDue' })],
  })
  renderApp('/billing')

  fireEvent.click(
    await screen.findByRole('button', { name: 'Cancel subscription' }),
  )
  const dialog = await screen.findByRole('alertdialog')
  expect(within(dialog).queryByText(/Everything works/)).toBeNull()
  expect(within(dialog).getByText(/sign in with the email/)).toBeTruthy()
})

test('while the portal opens, a new app version waits', async () => {
  const tab = { location: { href: '' }, opener: window, close: vi.fn() }
  vi.stubGlobal(
    'open',
    vi.fn(() => tab),
  )
  const later = deferredAnswer()
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [portalRoute]: later.answer,
  })
  renderApp('/billing')

  expect(hasUnsavedInput()).toBe(false)
  fireEvent.click(await screen.findByRole('button', { name: 'Manage payment' }))
  // At once, in the click: the page is hidden by the new tab right away.
  expect(hasUnsavedInput()).toBe(true)
  // Let the request leave before it is answered.
  await new Promise((resolve) => setTimeout(resolve, 50))
  later.send([201, { url: 'https://portal.example/login' }])
  await waitFor(() => expect(hasUnsavedInput()).toBe(false))
})

test('a subscription that is cancelled says when it ends', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [
      200,
      onPro({ subscription: subscription('PRO', '2027-03-12T10:00:00.000Z') }),
    ],
  })
  renderApp('/billing')

  expect(
    await screen.findByText(
      'Subscription ends on March 12, 2027. Access stays until then.',
    ),
  ).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Manage payment' })).toBeTruthy()
})

test('with no subscription there is nothing to manage', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro({ state: 'trial', subscription: null })],
  })
  renderApp('/billing')

  expect(await screen.findByText('Free trial')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Manage payment' })).toBeNull()
})

test('a subscription that ended still leads to the portal, for the invoices', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [
      200,
      onPro({ state: 'expired', subscription: null, everSubscribed: true }),
    ],
  })
  renderApp('/billing')

  expect(
    await screen.findByRole('button', { name: 'Manage payment' }),
  ).toBeTruthy()
})

test('a switch with no clear answer reads the plan again and says to check before repeating', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, onPro()],
    [planRoute]: [502, {}],
  })
  renderApp('/billing')

  fireEvent.click(
    within(await cardOf('Advanced')).getByRole('button', {
      name: 'Switch to Advanced',
    }),
  )
  fireEvent.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Switch',
    }),
  )

  expect(
    await screen.findByText(/Check the plan in a minute before trying again/),
  ).toBeTruthy()
  await waitFor(() =>
    expect(api.calls.filter((c) => c.route === route).length).toBeGreaterThan(
      1,
    ),
  )
})
