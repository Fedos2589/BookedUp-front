import { ApiError } from '@/apiFetch'

// The back's 402: `subscriptionRequired` (nothing paid or trial over) or
// `staffLimit` (the plan's masters are all there). undefined for any other error.
export function paymentRequiredCode(
  error: unknown,
): 'subscriptionRequired' | 'staffLimit' | undefined {
  if (!(error instanceof ApiError) || error.status !== 402) return undefined
  const code = (error.body as { code?: string } | undefined)?.code
  return code === 'subscriptionRequired' || code === 'staffLimit'
    ? code
    : undefined
}
