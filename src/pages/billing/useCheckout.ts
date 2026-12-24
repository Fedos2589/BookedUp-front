import { useMutation } from '@tanstack/react-query'

import { useBillingControllerCheckout } from '@/api/billing/billing'
import type {
  BillingControllerCheckoutBody,
  BillingControllerDescribe200Paddle,
} from '@/api/generated.schemas'
import { getPaddle } from '@/billing/paddle'

// «Subscribe»: the back makes the transaction for the plan, Paddle's overlay
// pays it and returns to /billing?paid=1. The customer's email is already in
// the transaction, and the language is Paddle's own pick.
export function useCheckout(
  businessId: string,
  paddle: NonNullable<BillingControllerDescribe200Paddle>,
) {
  const create = useBillingControllerCheckout()
  return useMutation({
    mutationFn: async (data: BillingControllerCheckoutBody) => {
      const { transactionId } = await create.mutateAsync({ businessId, data })
      const client = await getPaddle(paddle)
      client.Checkout.open({
        transactionId,
        settings: {
          displayMode: 'overlay',
          variant: 'one-page',
          successUrl: `${window.location.origin}/billing?paid=1`,
        },
      })
    },
  })
}
