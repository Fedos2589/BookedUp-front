import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { useBillingControllerCheckout } from '@/api/billing/billing'
import type {
  BillingControllerCheckoutBody,
  BillingControllerDescribe200Paddle,
} from '@/api/generated.schemas'
import { getPaddle, onPaddleEvent } from '@/billing/paddle'
import { useUnsavedInput } from '@/pwa/unsavedInput'

// «Subscribe»: Paddle loads first (a transaction is made only if the payment
// window can open), then the back makes the transaction for the plan and
// Paddle's overlay pays it and returns to /billing?paid=1. The language is
// Paddle's own pick. The customer enters their card in that window, so a new
// app version waits while it is open (it would reload the page under them).
export function useCheckout(
  businessId: string,
  paddle: NonNullable<BillingControllerDescribe200Paddle>,
) {
  const create = useBillingControllerCheckout()
  const [open, setOpen] = useState(false)
  useUnsavedInput(open)
  useEffect(() => {
    if (!open) return
    return onPaddleEvent(({ name }) => {
      if (name === 'checkout.closed' || name === 'checkout.completed')
        setOpen(false)
    })
  }, [open])

  return useMutation({
    mutationFn: async (data: BillingControllerCheckoutBody) => {
      const client = await getPaddle(paddle)
      const { transactionId } = await create.mutateAsync({ businessId, data })
      client.Checkout.open({
        transactionId,
        settings: {
          displayMode: 'overlay',
          variant: 'one-page',
          successUrl: `${window.location.origin}/billing?paid=1`,
        },
      })
      setOpen(true)
    },
  })
}
