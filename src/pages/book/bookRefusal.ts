import { ApiError } from '@/apiFetch'

// What the back's refusal of a booking means for the screen: the time is gone
// (back to step 2), the business takes no bookings any more (its off screen),
// the sign-in is gone (confirm the phone again), a text under the button (a
// locale key), or fields to mark.
export type Refusal =
  | { kind: 'taken' }
  | { kind: 'closed' }
  | { kind: 'signIn' }
  | {
      kind: 'text'
      key:
        | 'booking.tooMany'
        | 'booking.tooFar'
        | 'booking.tooManyAttempts'
        | 'booking.failed'
    }
  | { kind: 'fields'; fields: ('name' | 'note')[] }

const FIELDS = ['name', 'note'] as const

const bodyOf = (error: ApiError) =>
  (error.body ?? {}) as { code?: string; message?: unknown }

export function refusalOf(error: unknown): Refusal {
  if (!(error instanceof ApiError))
    return { kind: 'text', key: 'booking.failed' }
  const { code, message } = bodyOf(error)
  if (error.status === 401 && code === 'clientSignIn') return { kind: 'signIn' }
  // The subscription ended after the page loaded. Not for the client to fix.
  if (error.status === 402) return { kind: 'closed' }
  if (error.status === 409) {
    if (code === 'notFree' || code === 'full') return { kind: 'taken' }
    if (code === 'tooManyBookings')
      return { kind: 'text', key: 'booking.tooMany' }
    if (code === 'tooFar') return { kind: 'text', key: 'booking.tooFar' }
  }
  if (error.status === 429)
    return { kind: 'text', key: 'booking.tooManyAttempts' }
  if (error.status === 400) {
    const lines = Array.isArray(message) ? message.map(String) : []
    const fields = FIELDS.filter((field) =>
      lines.some((line) => line.startsWith(`${field}:`)),
    )
    if (fields.length > 0) return { kind: 'fields', fields: [...fields] }
  }
  return { kind: 'text', key: 'booking.failed' }
}

// The text under a cancel or a move that did not go through.
export function changeFailureKey(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 429) return 'booking.tooManyAttempts' as const
    if (error.status === 409 && bodyOf(error).code === 'tooFar')
      return 'booking.tooFar' as const
  }
  return 'booking.changeFailed' as const
}
