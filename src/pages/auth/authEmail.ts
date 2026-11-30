import { z } from 'zod'

// An address as the sign-in and the reset request take it.
export const emailSchema = z
  .string()
  .trim()
  .max(254, 'validation.tooLong')
  .pipe(z.email('validation.email'))
