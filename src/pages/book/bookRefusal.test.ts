import { expect, test } from 'vitest'

import { ApiError } from '@/apiFetch'
import { changeFailureKey, refusalOf } from './bookRefusal'

const badRequest = (...message: string[]) =>
  new ApiError(400, { statusCode: 400, error: 'Bad Request', message })

test('a 400 line naming a field by its path marks that field', () => {
  expect(refusalOf(badRequest('name: should not be empty'))).toEqual({
    kind: 'fields',
    fields: ['name'],
  })
})

test('a field name inside the text of another line is not a path', () => {
  expect(
    refusalOf(badRequest('staffId: name of the master is unknown')),
  ).toEqual({ kind: 'text', key: 'booking.failed' })
})

test('a 401 clientSignIn asks to confirm the phone again', () => {
  expect(
    refusalOf(new ApiError(401, { statusCode: 401, code: 'clientSignIn' })),
  ).toEqual({ kind: 'signIn' })
})

test('a 402 says the business no longer takes bookings', () => {
  expect(
    refusalOf(
      new ApiError(402, { statusCode: 402, code: 'subscriptionRequired' }),
    ),
  ).toEqual({ kind: 'closed' })
})

// Review of #49 — finding 2: a cancel or a move that failed says so.
test('a failed change says too many attempts for 429, else that it failed', () => {
  expect(changeFailureKey(new ApiError(429, undefined))).toBe(
    'booking.tooManyAttempts',
  )
  expect(changeFailureKey(new ApiError(500, undefined))).toBe(
    'booking.changeFailed',
  )
  expect(changeFailureKey(new TypeError('Failed to fetch'))).toBe(
    'booking.changeFailed',
  )
})

test('a 409 tooFar says the time is too far ahead, for a booking and for a move', () => {
  const tooFar = new ApiError(409, { statusCode: 409, code: 'tooFar' })
  expect(refusalOf(tooFar)).toEqual({ kind: 'text', key: 'booking.tooFar' })
  expect(changeFailureKey(tooFar)).toBe('booking.tooFar')
})
