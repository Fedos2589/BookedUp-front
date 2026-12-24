import { cleanup, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const initializePaddle = vi.hoisted(() => vi.fn())
vi.mock('@paddle/paddle-js', () => ({ initializePaddle }))

import { resetPaddle } from '@/billing/paddle'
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
  initializePaddle.mockResolvedValue({ Checkout: {} })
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
    }),
  )
  expect(screen.queryByRole('heading')).toBeNull()
})
