import { ApiError } from '@/apiFetch'

export const CONFLICT_TEXT = {
  email: 'validation.emailTaken',
  password: 'validation.wrongPassword',
}

// Which field a 409 is about. The body may be missing: a 409 need not be ours.
export function conflictField(
  error: unknown,
): keyof typeof CONFLICT_TEXT | undefined {
  if (!(error instanceof ApiError) || error.status !== 409) return undefined
  const field = (error.body as { field?: unknown } | undefined)?.field
  return field === 'email' || field === 'password' ? field : undefined
}
