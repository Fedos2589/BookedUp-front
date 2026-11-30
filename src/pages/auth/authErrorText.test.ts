import { expect, test } from 'vitest'

import { ApiError } from '@/apiFetch'
import i18n from '@/i18n'
import { authErrorText } from './authErrorText'

const t = i18n.t.bind(i18n)
const apiError = (status: number) => new ApiError(status, undefined)

test('429 is the limit text', () => {
  expect(authErrorText(t, apiError(429))).toBe(
    'Too many attempts. Try again later.',
  )
})

test.each([
  [apiError(500)],
  [apiError(400)],
  [new TypeError('offline')],
  [null],
])('anything else is the general failure (%s)', (error) => {
  expect(authErrorText(t, error)).toBe('Something went wrong. Try again.')
})
