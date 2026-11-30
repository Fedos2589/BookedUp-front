import type { TFunction } from 'i18next'

import { ApiError } from '@/apiFetch'

// The text for a failed sign-in, sign-up, invitation or reset request when the
// page has no answer of its own: the back's limit (429), else a general failure.
export function authErrorText(t: TFunction, error: unknown) {
  if (error instanceof ApiError && error.status === 429)
    return t('auth.tooManyAttempts')
  return t('auth.failed')
}
