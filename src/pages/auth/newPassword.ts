import { z } from 'zod'

// A password being set (sign-up, reset). Sign-in has no minimum: the back still
// accepts passwords made under an older rule.
export const newPasswordSchema = z
  .string()
  .min(8, 'validation.passwordMin')
  .max(256, 'validation.tooLong')
