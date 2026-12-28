import { z } from 'zod'

import { emailSchema } from '@/pages/auth/authEmail'

export const changeEmailSchema = z.object({
  email: emailSchema,
  // The current one, so no minimum: as at sign-in.
  password: z.string().min(1, 'validation.required'),
})

export type ChangeEmailForm = z.infer<typeof changeEmailSchema>
