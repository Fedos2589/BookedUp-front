import { initializePaddle, type Paddle } from '@paddle/paddle-js'

export interface PaddleConfig {
  environment: 'sandbox' | 'production'
  clientToken: string
}

// Paddle.js could not be loaded (the script was blocked or the network failed).
// The package keeps a failed load for good, so a second try in the same page
// fails the same way: only a reload helps.
export class PaddleLoadError extends Error {
  constructor(cause: unknown) {
    super(cause instanceof Error ? cause.message : 'Paddle did not load')
    this.name = 'PaddleLoadError'
  }
}

type PaddleEvent = { name?: string }
const listeners = new Set<(event: PaddleEvent) => void>()

// Paddle's checkout events (`checkout.completed`, `checkout.closed`…): its
// callback is set once, when Paddle starts, so this is how screens listen.
export function onPaddleEvent(listener: (event: PaddleEvent) => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

// One Paddle.js per token: it injects a script and a second Initialize with the
// same token would only repeat that.
const loads = new Map<string, Promise<Paddle>>()

// Paddle.js was already started for this token (an earlier visit to a page).
export const paddleStarted = (config: PaddleConfig) =>
  loads.has(config.clientToken)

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
    eventCallback: (event) => listeners.forEach((listener) => listener(event)),
  }).then(
    (paddle) => {
      // The package swallows a failed Initialize (a wrong token) and returns an
      // object that is not initialised.
      if (!paddle?.Initialized)
        throw new PaddleLoadError(new Error('Paddle did not start'))
      return paddle
    },
    (error: unknown) => {
      throw new PaddleLoadError(error)
    },
  )
  loads.set(config.clientToken, load)
  load.catch(() => loads.delete(config.clientToken))
  return load
}

// For tests: the memo outlives a test file's modules otherwise.
export function resetPaddle() {
  loads.clear()
}
