import { beforeEach, expect, test, vi } from 'vitest'

const initializePaddle = vi.hoisted(() => vi.fn())
vi.mock('@paddle/paddle-js', () => ({ initializePaddle }))

import { getPaddle, resetPaddle } from './paddle'

const config = { environment: 'sandbox', clientToken: 'test_token' } as const

beforeEach(() => {
  initializePaddle.mockReset()
  resetPaddle()
})

test('two calls with one token load Paddle once', async () => {
  const paddle = { Checkout: {} }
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

  const paddle = { Checkout: {} }
  initializePaddle.mockResolvedValueOnce(paddle)
  expect(await getPaddle(config)).toBe(paddle)
  expect(initializePaddle).toHaveBeenCalledTimes(2)
})

test('Paddle that does not start counts as a failed load', async () => {
  initializePaddle.mockResolvedValueOnce(undefined)
  await expect(getPaddle(config)).rejects.toThrow(/Paddle/)

  initializePaddle.mockResolvedValueOnce({ Checkout: {} })
  await getPaddle(config)
  expect(initializePaddle).toHaveBeenCalledTimes(2)
})
