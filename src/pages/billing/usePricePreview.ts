import { useQuery } from '@tanstack/react-query'

import type { BillingControllerDescribe200 } from '@/api/generated.schemas'
import { pricePreviewOptions } from '@/billing/pricePreview'

// Paddle's prices of the business's plans, when it can buy.
export function usePricePreview(billing: BillingControllerDescribe200) {
  const { paddle, plans } = billing
  return useQuery({
    ...pricePreviewOptions(
      paddle ?? undefined,
      plans.map((plan) => plan.priceId),
    ),
    enabled: !!paddle && billing.state !== 'exempt',
  })
}
