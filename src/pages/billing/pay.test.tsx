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
import { fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

beforeEach(() => {
  initializePaddle.mockReset()
  resetPaddle()
})
afterEach(cleanup)

test('without Paddle on the server the page says payment is unavailable', async () => {
  fakeApi({
    'GET /api/me': [401, {}],
    'GET /api/public/paddle': [404, { code: 'notFound' }],
  })
  renderApp('/pay?_ptxn=txn_1')

  expect(
    await screen.findByRole('heading', {
      name: 'Payment isn’t available right now',
    }),
  ).toBeTruthy()
  expect(initializePaddle).not.toHaveBeenCalled()
})

test('with the config the page starts Paddle with it', async () => {
  initializePaddle.mockResolvedValue({ Initialized: true, Checkout: {} })
  fakeApi({
    'GET /api/me': [401, {}],
    'GET /api/public/paddle': [
      200,
      { environment: 'sandbox', clientToken: 'test_abc' },
    ],
  })
  renderApp('/pay?_ptxn=txn_1')

  await waitFor(() =>
    expect(initializePaddle).toHaveBeenCalledWith({
      environment: 'sandbox',
      token: 'test_abc',
      eventCallback: expect.any(Function),
    }),
  )
  expect(screen.queryByRole('heading')).toBeNull()
})

const configured = () =>
  fakeApi({
    'GET /api/me': [401, {}],
    'GET /api/public/paddle': [
      200,
      { environment: 'sandbox', clientToken: 'test_abc' },
    ],
  })
const emit = (name: string) =>
  act(() => initializePaddle.mock.calls[0][0].eventCallback({ name }))

test('a link without a transaction says so and starts nothing', async () => {
  configured()
  renderApp('/pay')

  expect(
    await screen.findByRole('heading', {
      name: 'This payment link is incomplete. Open it again from the email.',
    }),
  ).toBeTruthy()
  expect(initializePaddle).not.toHaveBeenCalled()
})

test('a closed payment window offers to open it again, and a paid one says thanks', async () => {
  const open = vi.fn()
  initializePaddle.mockResolvedValue({ Initialized: true, Checkout: { open } })
  configured()
  renderApp('/pay?_ptxn=txn_1')
  await waitFor(() => expect(initializePaddle).toHaveBeenCalled())
  // Paddle's window is on screen: a new app version would wipe the card.
  await waitFor(() => expect(hasUnsavedInput()).toBe(true))

  emit('checkout.closed')
  expect(
    await screen.findByRole('heading', {
      name: 'The payment window is closed',
    }),
  ).toBeTruthy()
  expect(hasUnsavedInput()).toBe(false)

  fireEvent.click(screen.getByRole('button', { name: 'Open the payment' }))
  expect(open).toHaveBeenCalledWith({ transactionId: 'txn_1' })

  emit('checkout.completed')
  expect(
    await screen.findByRole('heading', {
      name: 'Payment received. Thank you!',
    }),
  ).toBeTruthy()
})

test('a checkout error is said, with a way to open the payment again', async () => {
  const open = vi.fn()
  initializePaddle.mockResolvedValue({ Initialized: true, Checkout: { open } })
  configured()
  renderApp('/pay?_ptxn=txn_1')
  await waitFor(() => expect(initializePaddle).toHaveBeenCalled())

  emit('checkout.error')
  expect(
    await screen.findByRole('heading', { name: 'The payment can’t be opened' }),
  ).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Open the payment' }))
  expect(open).toHaveBeenCalledWith({ transactionId: 'txn_1' })
})

test('coming back to the page with Paddle already started offers to open the payment', async () => {
  const open = vi.fn()
  initializePaddle.mockResolvedValue({ Initialized: true, Checkout: { open } })
  configured()
  renderApp('/pay?_ptxn=txn_1')
  await waitFor(() => expect(initializePaddle).toHaveBeenCalled())
  cleanup()

  renderApp('/pay?_ptxn=txn_1')
  fireEvent.click(
    await screen.findByRole('button', { name: 'Open the payment' }),
  )
  expect(open).toHaveBeenCalledWith({ transactionId: 'txn_1' })
})
