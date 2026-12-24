import { initializePaddle, type Paddle } from '@paddle/paddle-js'

export interface PaddleConfig {
  environment: 'sandbox' | 'production'
  clientToken: string
}

// One Paddle.js per token: it injects a script and a second Initialize with the
// same token would only repeat that. A failed load leaves the memo, so a retry works.
const loads = new Map<string, Promise<Paddle>>()

export function getPaddle(config: PaddleConfig): Promise<Paddle> {
  // Never a default: sandbox money on production (or the reverse) is worse than a broken page.
  if (!config.environment) {
    return Promise.reject(new Error('Paddle environment is missing'))
  }
  const existing = loads.get(config.clientToken)
  if (existing) return existing

  const load = initializePaddle({
    environment: config.environment,
    token: config.clientToken,
  }).then((paddle) => {
    if (!paddle) throw new Error('Paddle did not start')
    return paddle
  })
  loads.set(config.clientToken, load)
  load.catch(() => loads.delete(config.clientToken))
  return load
}

// For tests: the memo outlives a test file's modules otherwise.
export function resetPaddle() {
  loads.clear()
}
