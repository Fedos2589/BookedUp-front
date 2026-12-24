import { beforeEach, expect, test, vi } from 'vitest'

const initializePaddle = vi.hoisted(() => vi.fn())
vi.mock('@paddle/paddle-js', () => ({ initializePaddle }))

import {
  getPaddle,
  onPaddleEvent,
  PaddleLoadError,
  resetPaddle,
} from './paddle'

const config = { environment: 'sandbox', clientToken: 'test_token' } as const

beforeEach(() => {
  initializePaddle.mockReset()
  resetPaddle()
})

test('two calls with one token load Paddle once', async () => {
  const paddle = { Initialized: true, Checkout: {} }
  initializePaddle.mockResolvedValue(paddle)

  const [first, second] = await Promise.all([
    getPaddle(config),
    getPaddle(config),
  ])

  expect(first).toBe(paddle)
  expect(second).toBe(paddle)
  expect(initializePaddle).toHaveBeenCalledTimes(1)
  expect(initializePaddle).toHaveBeenCalledWith({
    environment: 'sandbox',
    token: 'test_token',
    eventCallback: expect.any(Function),
  })
})

test('a missing environment is an error, never a default', async () => {
  await expect(
    getPaddle({ clientToken: 'test_token' } as never),
  ).rejects.toThrow(/environment/)
  expect(initializePaddle).not.toHaveBeenCalled()
})

test('after a failed load the next call tries again', async () => {
  initializePaddle.mockRejectedValueOnce(new Error('offline'))
  await expect(getPaddle(config)).rejects.toThrow('offline')

  const paddle = { Initialized: true, Checkout: {} }
  initializePaddle.mockResolvedValueOnce(paddle)
  expect(await getPaddle(config)).toBe(paddle)
  expect(initializePaddle).toHaveBeenCalledTimes(2)
})

test('Paddle that does not start counts as a failed load', async () => {
  initializePaddle.mockResolvedValueOnce(undefined)
  await expect(getPaddle(config)).rejects.toThrow(/Paddle/)

  initializePaddle.mockResolvedValueOnce({ Initialized: true, Checkout: {} })
  await getPaddle(config)
  expect(initializePaddle).toHaveBeenCalledTimes(2)
})

test('Paddle that returns not initialised (a wrong token) is a failed load', async () => {
  initializePaddle.mockResolvedValueOnce({ Initialized: false, Checkout: {} })
  await expect(getPaddle(config)).rejects.toBeInstanceOf(PaddleLoadError)
})

test('a load that fails is a PaddleLoadError with the reason', async () => {
  initializePaddle.mockRejectedValueOnce(new Error('Failed to load Paddle.js'))
  await expect(getPaddle(config)).rejects.toBeInstanceOf(PaddleLoadError)
  initializePaddle.mockRejectedValueOnce(new Error('Failed to load Paddle.js'))
  await expect(getPaddle(config)).rejects.toThrow('Failed to load Paddle.js')
})

test('Paddle’s events reach whoever listens, until they stop', async () => {
  initializePaddle.mockResolvedValue({ Initialized: true, Checkout: {} })
  await getPaddle(config)
  const { eventCallback } = initializePaddle.mock.calls[0][0]
  const seen: (string | undefined)[] = []
  const stop = onPaddleEvent(({ name }) => seen.push(name))

  eventCallback({ name: 'checkout.closed' })
  stop()
  eventCallback({ name: 'checkout.completed' })

  expect(seen).toEqual(['checkout.closed'])
})
