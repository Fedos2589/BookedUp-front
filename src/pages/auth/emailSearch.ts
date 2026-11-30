// The back's `emailSchema` limit. A longer `?email=` is not an address of ours.
const MAX_EMAIL = 254

// `?email=` from sign-in to the reset request: only a string of that length.
export const emailOf = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length <= MAX_EMAIL ? value : undefined
