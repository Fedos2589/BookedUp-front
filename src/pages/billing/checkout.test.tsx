// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const initializePaddle = vi.hoisted(() => vi.fn())
vi.mock('@paddle/paddle-js', () => ({ initializePaddle }))

import { resetPaddle } from '@/billing/paddle'
import { hasUnsavedInput } from '@/pwa/unsavedInput'
import { account, billing, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

const business = account.businesses[0].id
const route = `GET /api/businesses/${business}/billing`
const paddleOn = { environment: 'sandbox', clientToken: 'test_abc' }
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
// A business that can buy: Paddle on, a trial running.
const buyer = { ...billing, state: 'trial', paddle: paddleOn, plans }
const live = {
  plan: 'PRO',
  interval: 'MONTH',
  status: 'ACTIVE',
  currentPeriodEndsAt: '2027-02-12T10:00:00.000Z',
  cancelAt: null,
}
// Every tier has a price of its own, never one for all.
const priceOf = (priceId: string) => `$${priceId.length}.${priceId.slice(4, 6)}`
const PAID = 'Payment received. The plan turns on in a minute.'
const open = vi.fn()

beforeEach(() => {
  sessionStorage.clear()
  initializePaddle.mockReset()
  resetPaddle()
  open.mockReset()
  initializePaddle.mockResolvedValue({
    Initialized: true,
    PricePreview: async ({ items }: { items: { priceId: string }[] }) => ({
      data: {
        currencyCode: 'USD',
        details: {
          lineItems: items.map(({ priceId }) => ({
            price: { id: priceId },
            formattedTotals: { total: priceOf(priceId) },
            // 12 months at 100 against a year at 1 000: 17 % off.
            unitTotals: { total: priceId.endsWith('YEAR') ? '1000' : '100' },
          })),
        },
      },
    }),
    Checkout: { open },
  })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('each plan shows its own price for the chosen period', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing')

  // The dearer offer is the first thing seen.
  const year = ['STARTER', 'PRO', 'ADVANCED'].map((p) =>
    priceOf(`pri_${p}_YEAR`),
  )
  expect(new Set(year).size).toBe(3)
  for (const price of year) expect(await screen.findByText(price)).toBeTruthy()
  // The year is what opens, and its tab is the first.
  expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
    'Yearly',
    'Monthly',
  ])

  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))
  for (const p of ['STARTER', 'PRO', 'ADVANCED'])
    expect(await screen.findByText(priceOf(`pri_${p}_MONTH`))).toBeTruthy()
  expect(screen.queryByText(year[0])).toBeNull()
  // The dearest plan comes first.
  expect(
    screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent),
  ).toEqual(['Advanced', 'Pro', 'Starter'])
  // The masters come from the back's plans.
  expect(screen.getByText('1 master')).toBeTruthy()
  expect(screen.getByText('Up to 5 masters')).toBeTruthy()
  expect(screen.getByText('Any number of masters')).toBeTruthy()
})

test('the yearly tab says how much a year saves', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing')

  await screen.findByText(priceOf('pri_PRO_YEAR'))
  expect(screen.getByText('−17%')).toBeTruthy()
})

test('the yearly price is also told per month, the monthly one is not', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing')

  await screen.findByText(priceOf('pri_PRO_YEAR'))
  // 1 000 cents a year is $0.83 a month.
  expect(screen.getAllByText('$0.83 per month')).toHaveLength(3)
  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))
  await screen.findByText(priceOf('pri_PRO_MONTH'))
  expect(screen.queryByText('$0.83 per month')).toBeNull()
})

test('only the dearest plan is recommended', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing')

  await screen.findByText(priceOf('pri_PRO_YEAR'))
  const cards = screen
    .getAllByRole('listitem')
    .filter((li) => li.querySelector('h3'))
  const recommended = cards.filter((li) =>
    li.textContent?.includes('Recommended'),
  )
  expect(recommended).toHaveLength(1)
  expect(recommended[0].querySelector('h3')?.textContent).toBe('Advanced')
})

test('when the plans save different shares, each plan row says its own', async () => {
  const year: Record<string, string> = {
    STARTER: '1000',
    PRO: '900',
    ADVANCED: '1000',
  }
  initializePaddle.mockResolvedValue({
    Initialized: true,
    PricePreview: async ({ items }: { items: { priceId: string }[] }) => ({
      data: {
        currencyCode: 'USD',
        details: {
          lineItems: items.map(({ priceId }) => ({
            price: { id: priceId },
            formattedTotals: { total: priceOf(priceId) },
            unitTotals: {
              total: priceId.endsWith('YEAR')
                ? year[priceId.split('_')[1]]
                : '100',
            },
          })),
        },
      },
    }),
    Checkout: { open },
  })
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing')

  await screen.findByText(priceOf('pri_PRO_YEAR'))
  // Not one badge by the tab: one on each row, with its own number.
  expect(screen.getAllByText('−17%')).toHaveLength(2)
  expect(screen.getAllByText('−25%')).toHaveLength(1)
  const pro = (await screen.findByRole('heading', { name: 'Pro' })).closest(
    'li',
  )!
  expect(pro.textContent).toContain('−25%')
})

test('no saving is shown when Paddle gave no monthly price', async () => {
  initializePaddle.mockResolvedValue({
    Initialized: true,
    PricePreview: async () => ({
      data: {
        currencyCode: 'USD',
        details: {
          lineItems: ['STARTER', 'PRO', 'ADVANCED'].map((p) => ({
            price: { id: `pri_${p}_YEAR` },
            formattedTotals: { total: priceOf(`pri_${p}_YEAR`) },
            unitTotals: { total: '1000' },
          })),
        },
      },
    }),
    Checkout: { open },
  })
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing')

  fireEvent.click(await screen.findByRole('tab', { name: 'Yearly' }))
  await screen.findByText(priceOf('pri_PRO_YEAR'))
  expect(screen.queryByText(/−\d+%/)).toBeNull()
})

test('what every plan includes is said once, above the plans', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing')

  await screen.findByText(priceOf('pri_PRO_YEAR'))
  expect(screen.getAllByText('Online booking page')).toHaveLength(1)
  expect(screen.getByText('Included in every plan')).toBeTruthy()
})

test('Subscribe on Pro, yearly, creates that checkout and opens it', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, buyer],
    [`POST /api/businesses/${business}/billing/checkout`]: [
      201,
      { transactionId: 'txn_42' },
    ],
  })
  renderApp('/billing')

  fireEvent.click(await screen.findByRole('tab', { name: 'Yearly' }))
  const buttons = await screen.findAllByRole('button', { name: 'Subscribe' })
  fireEvent.click(buttons[1])

  await waitFor(() =>
    expect(open).toHaveBeenCalledWith({
      transactionId: 'txn_42',
      settings: {
        displayMode: 'overlay',
        variant: 'one-page',
        successUrl: `${window.location.origin}/billing?paid=1`,
      },
    }),
  )
  expect(api.calls.find((call) => call.route.startsWith('POST'))?.body).toEqual(
    { plan: 'PRO', interval: 'YEAR' },
  )
})

test('a checkout the back refuses says so', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, buyer],
    [`POST /api/businesses/${business}/billing/checkout`]: [500, {}],
  })
  renderApp('/billing')

  fireEvent.click(
    (await screen.findAllByRole('button', { name: 'Subscribe' }))[0],
  )

  expect(
    await screen.findByText('Couldn’t open the payment. Try again.'),
  ).toBeTruthy()
  expect(open).not.toHaveBeenCalled()
})

test('without Paddle, or for a free business, there are no plans', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, { ...buyer, paddle: null }],
  })
  renderApp('/billing')
  expect(await screen.findByText('Free trial')).toBeTruthy()
  expect(screen.queryByRole('tab', { name: 'Yearly' })).toBeNull()
  cleanup()

  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, { ...buyer, state: 'exempt' }],
  })
  renderApp('/billing')
  expect(await screen.findByText('Free forever')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Subscribe' })).toBeNull()
})

test('with a live subscription the plans have no Subscribe button', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, { ...buyer, state: 'active', subscription: live }],
  })
  renderApp('/billing')

  expect(await screen.findByText('Plan Pro')).toBeTruthy()
  expect(await screen.findByText(priceOf('pri_PRO_MONTH'))).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Subscribe' })).toBeNull()
})

test('back from the checkout, the page waits for the plan and then drops ?paid', async () => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  })
  let state = 'trial'
  fakeApi({
    'GET /api/me': [200, account],
    [route]: () => [
      200,
      { ...buyer, state, subscription: state === 'active' ? live : null },
    ],
  })
  const { router } = renderApp('/billing?paid=1')

  expect(await screen.findByText(PAID)).toBeTruthy()
  expect(router.state.location.search).toEqual({ paid: true })

  state = 'active'
  await vi.advanceTimersByTimeAsync(3100)
  await waitFor(() => expect(screen.queryByText(PAID)).toBeNull())
  await waitFor(() => expect(router.state.location.search).toEqual({}))
  expect(screen.getByText('Plan Pro')).toBeTruthy()
})

test('a minute without the plan says it is still processing, and keeps ?paid', async () => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  })
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  const { router } = renderApp('/billing?paid=1')
  await screen.findByText(PAID)

  await vi.advanceTimersByTimeAsync(60_100)

  expect(
    await screen.findByText(
      'The payment is still being processed. No need to pay again: the plan turns on as soon as it arrives.',
    ),
  ).toBeTruthy()
  // A reload must not offer «Subscribe» again before the plan is there.
  expect(router.state.location.search).toEqual({ paid: true })
  expect(screen.queryByRole('button', { name: 'Subscribe' })).toBeNull()
})

test('the plan that arrives after the return opens on its own period, marked', async () => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  })
  let state = 'trial'
  fakeApi({
    'GET /api/me': [200, account],
    [route]: () => [
      200,
      {
        ...buyer,
        state,
        subscription: state === 'active' ? { ...live, interval: 'YEAR' } : null,
      },
    ],
  })
  renderApp('/billing?paid=1')
  await screen.findByText(PAID)

  state = 'active'
  await vi.advanceTimersByTimeAsync(3100)

  expect(
    await screen.findByRole('tab', { name: 'Yearly', selected: true }),
  ).toBeTruthy()
  expect(screen.getByText('Your plan')).toBeTruthy()
})

test('while one checkout is being made, the other plans cannot start one', async () => {
  let finish: () => void = () => {}
  const api = fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, buyer],
    [`POST /api/businesses/${business}/billing/checkout`]: () =>
      new Promise((resolve) => {
        finish = () => resolve([201, { transactionId: 'txn_1' }])
      }),
  })
  renderApp('/billing')

  const buttons = await screen.findAllByRole('button', { name: 'Subscribe' })
  fireEvent.click(buttons[0])
  await waitFor(() =>
    expect(api.calls.some((c) => c.route.startsWith('POST'))).toBe(true),
  )
  fireEvent.click(screen.getAllByRole('button', { name: 'Subscribe' })[1])

  // Time for a second request to leave, were it started.
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(api.calls.filter((c) => c.route.startsWith('POST'))).toHaveLength(1)
  finish()
  await waitFor(() => expect(open).toHaveBeenCalledTimes(1))
})

test('a checkout refused because the plan exists says so and reads the plan again', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, buyer],
    [`POST /api/businesses/${business}/billing/checkout`]: [409, {}],
  })
  renderApp('/billing')

  fireEvent.click(
    (await screen.findAllByRole('button', { name: 'Subscribe' }))[0],
  )

  expect(
    await screen.findByText('The subscription is already active.'),
  ).toBeTruthy()
  await waitFor(() =>
    expect(api.calls.filter((c) => c.route === route).length).toBeGreaterThan(
      1,
    ),
  )
})

test('while the plan is awaited after the payment, nothing can be bought again', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing?paid=1')

  await screen.findByText(PAID)
  await screen.findByText(priceOf('pri_PRO_YEAR'))
  expect(screen.queryByRole('button', { name: 'Subscribe' })).toBeNull()
})

test('an answer slower than the interval is still taken', async () => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  })
  let state = 'trial'
  fakeApi({
    'GET /api/me': [200, account],
    [route]: async () => {
      // 4 s to answer, while it is asked for every 3 s.
      await new Promise((resolve) => setTimeout(resolve, 4000))
      return [
        200,
        { ...buyer, state, subscription: state === 'active' ? live : null },
      ]
    },
  })
  renderApp('/billing?paid=1')
  await screen.findByText(PAID)

  // The page's own first answer comes (still a trial); the webhook then lands.
  await vi.advanceTimersByTimeAsync(4500)
  state = 'active'
  await vi.advanceTimersByTimeAsync(20_000)

  await waitFor(() => expect(screen.queryByText(PAID)).toBeNull())
  expect(screen.queryByText(/still being processed/)).toBeNull()
  expect(screen.getByText('Plan Pro')).toBeTruthy()
})

test('while the payment window is open a new app version waits', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, buyer],
    [`POST /api/businesses/${business}/billing/checkout`]: [
      201,
      { transactionId: 'txn_42' },
    ],
  })
  renderApp('/billing')

  fireEvent.click(
    (await screen.findAllByRole('button', { name: 'Subscribe' }))[0],
  )
  await waitFor(() => expect(open).toHaveBeenCalled())
  expect(hasUnsavedInput()).toBe(true)

  act(() =>
    initializePaddle.mock.calls[0][0].eventCallback({
      name: 'checkout.closed',
    }),
  )
  await waitFor(() => expect(hasUnsavedInput()).toBe(false))
})

test('when Paddle cannot load, no transaction is made and the page says to reload', async () => {
  initializePaddle.mockReset()
  initializePaddle.mockRejectedValue(new Error('Failed to load Paddle.js'))
  const api = fakeApi({ 'GET /api/me': [200, account], [route]: [200, buyer] })
  renderApp('/billing')

  fireEvent.click(
    (await screen.findAllByRole('button', { name: 'Subscribe' }))[0],
  )

  expect(
    await screen.findByText(
      'Couldn’t load the payment service. Reload the page.',
    ),
  ).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
  expect(api.calls.some((call) => call.route.startsWith('POST'))).toBe(false)
})

test('a click on a link to /billing after paying does not offer a second payment', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, buyer],
  })
  const { router } = renderApp('/billing?paid=1')
  expect(await screen.findByText(PAID)).toBeTruthy()

  await act(() => router.navigate({ to: '/billing', search: {} }))

  expect(screen.getByText(PAID)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Subscribe' })).toBeNull()
})

test('a plan with fewer masters than the business has warns before the payment', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, { ...buyer, staffCount: 3 }],
  })
  renderApp('/billing')

  // Starter takes 1 master, Pro 5: only the first card warns.
  await screen.findAllByRole('button', { name: 'Subscribe' })
  expect(screen.getAllByText(/3 masters/)).toHaveLength(1)
})
