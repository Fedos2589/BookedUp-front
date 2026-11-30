// The back's reset token: 32 random bytes as base64url, always 43 characters.
// Anything else in `?token=` is a dead link, no request needed.
const RESET_TOKEN = /^[A-Za-z0-9_-]{43}$/

export const resetTokenOf = (value: unknown): string | undefined =>
  typeof value === 'string' && RESET_TOKEN.test(value) ? value : undefined
