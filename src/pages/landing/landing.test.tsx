// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const initializePaddle = vi.hoisted(() => vi.fn())
vi.mock('@paddle/paddle-js', () => ({ initializePaddle }))

import { resetPaddle } from '@/billing/paddle'
import i18n from '@/i18n'
import { meQueryKey } from '@/auth/session'
import { account, deferredAnswer, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

beforeEach(() => {
  initializePaddle.mockReset()
  resetPaddle()
})

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('en')
})

test('a guest sees the landing with create-account CTAs and a sign-in link', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/')

  expect(
    await screen.findByRole('heading', {
      name: 'Online booking for your business',
    }),
  ).toBeTruthy()
  const ctaLinks = await screen.findAllByRole('link', {
    name: 'Create a free account',
  })
  expect(ctaLinks.length).toBeGreaterThan(0)
  expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy()
})

test('a signed-in owner on the landing sees open-cabinet CTAs, no sign-in link', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  renderApp('/')

  const ctaLinks = await screen.findAllByRole('link', {
    name: 'Open the cabinet',
  })
  expect(ctaLinks.length).toBeGreaterThan(0)
  expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
})

test('the landing does not redirect a guest to sign in', async () => {
  fakeApi({ 'GET /api/me': [401] })
  const { router } = renderApp('/')

  expect(
    await screen.findByRole('heading', {
      name: 'Online booking for your business',
    }),
  ).toBeTruthy()
  expect(router.state.location.pathname).toBe('/')
})

test('/ru shows the landing in Russian', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/ru')

  expect(
    await screen.findByRole('heading', {
      name: 'Онлайн-запись для вашего бизнеса',
    }),
  ).toBeTruthy()
})

const PLANS = ['STARTER', 'PRO', 'ADVANCED'] as const
const INTERVALS = ['MONTH', 'YEAR'] as const
// Limits unlike the built-in ones, to see which side they came from.
const LIMITS = { STARTER: 3, PRO: 9, ADVANCED: null }
const paddleConfig = {
  environment: 'sandbox',
  clientToken: 'test_abc',
  plans: PLANS.flatMap((plan) =>
    INTERVALS.map((interval) => ({
      plan,
      interval,
      priceId: `pri_${plan}_${interval}`,
      staffLimit: LIMITS[plan],
    })),
  ),
}

// PLN amounts whose yearly savings differ per plan.
const ZLOTY: Record<string, number> = {
  pri_STARTER_MONTH: 4900,
  pri_STARTER_YEAR: 49900,
  pri_PRO_MONTH: 14900,
  pri_PRO_YEAR: 149900,
  pri_ADVANCED_MONTH: 29900,
  pri_ADVANCED_YEAR: 299900,
}
const zloty = (priceId: string) => `${ZLOTY[priceId] / 100} zł`

function paddleAnswers(missing?: string) {
  initializePaddle.mockResolvedValue({
    Initialized: true,
    PricePreview: async ({ items }: { items: { priceId: string }[] }) => ({
      data: {
        currencyCode: 'PLN',
        details: {
          lineItems: items
            .filter(({ priceId }) => priceId !== missing)
            .map(({ priceId }) => ({
              price: { id: priceId },
              formattedTotals: { total: zloty(priceId) },
              unitTotals: { total: String(ZLOTY[priceId]) },
            })),
        },
      },
    }),
  })
}

function visitWithPaddle() {
  fakeApi({
    'GET /api/me': [401],
    'GET /api/public/paddle': [200, paddleConfig],
  })
  return renderApp('/')
}

async function expectBasePrices() {
  await screen.findByRole('heading', { name: 'Simple pricing' })
  for (const price of ['$129.99', '$399.99', '$899.99'])
    expect(screen.getByText(price)).toBeTruthy()
}

test('without online payment the pricing shows the base USD prices', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/')

  await expectBasePrices()
  expect(screen.getByText('Up to 2 masters')).toBeTruthy()
  expect(screen.getByText('Up to 8 masters')).toBeTruthy()
  expect(screen.getByText('Any number of masters')).toBeTruthy()
  // Every base plan saves the same: one badge, by the toggle.
  expect(screen.getAllByText('−17%')).toHaveLength(1)

  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))
  for (const price of ['$12.99', '$39.99', '$89.99'])
    expect(screen.getByText(price)).toBeTruthy()
})

test("Paddle's prices and the back's limits replace the built-in ones", async () => {
  paddleAnswers()
  visitWithPaddle()

  expect(await screen.findByText(zloty('pri_PRO_YEAR'))).toBeTruthy()
  expect(screen.getByText(zloty('pri_STARTER_YEAR'))).toBeTruthy()
  expect(screen.getByText(zloty('pri_ADVANCED_YEAR'))).toBeTruthy()
  expect(screen.queryByText(/\$/)).toBeNull()
  expect(screen.getByText('Up to 3 masters')).toBeTruthy()
  expect(screen.getByText('Up to 9 masters')).toBeTruthy()
  // The savings differ: each card says its own.
  expect(screen.getByText('−15%')).toBeTruthy()
  expect(screen.getAllByText('−16%')).toHaveLength(2)

  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))
  expect(screen.getByText(zloty('pri_PRO_MONTH'))).toBeTruthy()
  expect(screen.queryByText('−15%')).toBeNull()
})

test('a blocked Paddle.js leaves the base prices', async () => {
  initializePaddle.mockRejectedValue(new Error('blocked'))
  const { queryClient } = visitWithPaddle()

  await screen.findByText('Up to 9 masters')
  // The base prices are there before the refusal too: wait for the refusal.
  await waitFor(() =>
    expect(
      queryClient
        .getQueryCache()
        .findAll({ queryKey: ['pricePreview'] })
        .some((query) => query.state.status === 'error'),
    ).toBe(true),
  )
  await expectBasePrices()
})

test('one server error on the Paddle settings is retried', async () => {
  paddleAnswers()
  let failed = false
  fakeApi({
    'GET /api/me': [401],
    'GET /api/public/paddle': () => {
      if (failed) return [200, paddleConfig]
      failed = true
      return [502]
    },
  })
  renderApp('/')

  expect(await screen.findByText(zloty('pri_PRO_YEAR'))).toBeTruthy()
})

test('a PricePreview that never answers leaves the base prices', async () => {
  const preview = vi.fn(() => new Promise(() => {}))
  initializePaddle.mockResolvedValue({
    Initialized: true,
    PricePreview: preview,
  })
  visitWithPaddle()

  await waitFor(() => expect(preview).toHaveBeenCalled())
  await expectBasePrices()
})

test('one price missing keeps the base prices for every plan', async () => {
  paddleAnswers('pri_STARTER_MONTH')
  const { queryClient } = visitWithPaddle()

  // Wait for the preview to be in, then nothing of it may be on screen.
  await waitFor(() =>
    expect(
      // The first entry is the query of the moment before the config answered.
      queryClient
        .getQueriesData({ queryKey: ['pricePreview'] })
        .some(([, data]) => data),
    ).toBe(true),
  )
  await expectBasePrices()
  expect(screen.queryByText(/zł/)).toBeNull()
})

test('/ru is Russian all over: text, footer, <html lang>, whatever the browser speaks', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/ru')

  await screen.findByRole('heading', {
    name: 'Онлайн-запись для вашего бизнеса',
  })
  expect(document.documentElement.lang).toBe('ru')
  expect(screen.getByRole('button', { name: 'Язык: Русский' })).toBeTruthy()
})

test('the language switch on the landing moves between / and /ru', async () => {
  fakeApi({ 'GET /api/me': [401], 'PUT /api/locale': [204] })
  const { router } = renderApp('/')
  await screen.findByRole('heading', {
    name: 'Online booking for your business',
  })

  fireEvent.click(screen.getByRole('button', { name: 'Language: English' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Русский' }))

  await screen.findByRole('heading', {
    name: 'Онлайн-запись для вашего бизнеса',
  })
  expect(router.state.location.pathname).toBe('/ru')
  expect(document.documentElement.lang).toBe('ru')
})

test("the account's language does not override the landing's address", async () => {
  fakeApi({
    'GET /api/me': [
      200,
      { ...account, user: { ...account.user, locale: 'ru' } },
    ],
  })
  renderApp('/')

  await screen.findByRole('heading', {
    name: 'Online booking for your business',
  })
  await screen.findAllByRole('link', { name: 'Open the cabinet' })
  expect(document.documentElement.lang).toBe('en')
})

test('a session ending in another tab leaves the landing in place as a guest view', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  const { router, queryClient } = renderApp('/')
  await screen.findAllByRole('link', { name: 'Open the cabinet' })

  fakeApi({ 'GET /api/me': [401] })
  await queryClient.refetchQueries({ queryKey: meQueryKey() })

  expect(router.state.location.pathname).toBe('/')
  await waitFor(() =>
    expect(
      screen.getAllByRole('link', { name: 'Create a free account' }).length,
    ).toBeGreaterThan(0),
  )
})

test('a failing /me does not keep the guest waiting through retries', async () => {
  const api = fakeApi({ 'GET /api/me': [502] })
  renderApp('/')

  expect(
    (await screen.findAllByRole('link', { name: 'Create a free account' }))
      .length,
  ).toBeGreaterThan(0)
  expect(api.calls.filter((c) => c.route === 'GET /api/me')).toHaveLength(1)
})

test('pricing buttons wait for /me too, instead of offering sign-up to an owner', async () => {
  const later = deferredAnswer()
  fakeApi({ 'GET /api/me': later.answer })
  renderApp('/')
  await screen.findByRole('heading', { name: 'Simple pricing' })

  expect(
    screen.queryByRole('link', { name: 'Create a free account' }),
  ).toBeNull()
})

test('the owner entering the cabinet right after choosing a language keeps the choice', async () => {
  const locale = deferredAnswer()
  fakeApi({
    'GET /api/me': [200, account],
    'PUT /api/locale': locale.answer,
  })
  const { router } = renderApp('/')
  await screen.findAllByRole('link', { name: 'Open the cabinet' })

  fireEvent.click(screen.getByRole('button', { name: 'Language: English' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Русский' }))
  await router.navigate({ to: '/today' })

  await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
  expect(i18n.language).toBe('ru')
  locale.send([204])
})
