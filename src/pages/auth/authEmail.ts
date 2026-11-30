import { z } from 'zod'

// An address as the sign-in and the reset request take it.
export const emailSchema = z.string().trim().pipe(z.email('validation.email'))
