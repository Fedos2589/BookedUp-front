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
import { account, billing, fakeApi } from '@/test/fakeApi'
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
    PricePreview: async ({ items }: { items: { priceId: string }[] }) => ({
      data: {
        details: {
          lineItems: items.map(({ priceId }) => ({
            price: { id: priceId },
            formattedTotals: { total: priceOf(priceId) },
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
  for (const name of ['Starter', 'Advanced'])
    expect(
      within(await cardOf(name)).getByRole('button', { name: 'Switch' }),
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
    within(await cardOf('Starter')).getByRole('button', { name: 'Switch' }),
  )
  const dialog = await screen.findByRole('alertdialog', {
    name: 'Switch to Starter?',
  })
  expect(
    within(dialog).getByText(`${priceOf('pri_STARTER_MONTH')} per month`),
  ).toBeTruthy()
  expect(within(dialog).getByText(/pay the difference/)).toBeTruthy()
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

  // The webhook has not come yet: still Pro, the dialog waits.
  await vi.advanceTimersByTimeAsync(3100)
  expect(screen.getByRole('alertdialog')).toBeTruthy()

  plan = 'STARTER'
  await vi.advanceTimersByTimeAsync(3100)
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(within(await cardOf('Starter')).getByText('Your plan')).toBeTruthy()
})

test('an upgrade has no warning about masters', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, onPro()] })
  renderApp('/billing')

  fireEvent.click(
    within(await cardOf('Advanced')).getByRole('button', { name: 'Switch' }),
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
    within(await cardOf('Advanced')).getByRole('button', { name: 'Switch' }),
  )
  fireEvent.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Switch',
    }),
  )

  expect(
    await screen.findByText('Couldn’t switch the plan. Try again.'),
  ).toBeTruthy()
  expect(screen.getByRole('alertdialog')).toBeTruthy()
})

test('«Manage payment» goes to the portal the back returns', async () => {
  const assign = vi.fn()
  vi.stubGlobal('location', { ...window.location, assign })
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
      'Subscription ends on March 12. Access stays until then.',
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
