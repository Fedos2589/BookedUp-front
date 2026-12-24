import { useMutation } from '@tanstack/react-query'

import { useBillingControllerPortal } from '@/api/billing/billing'

// «Manage payment»: Paddle's portal (card, invoices, cancel) is a page of
// theirs, with one sign-in page for everyone (the payer enters the email used
// to pay); the back gives its address, and this tab goes there.
export function useManagePayment(businessId: string) {
  const portal = useBillingControllerPortal()
  return useMutation({
    mutationFn: async () => {
      const { url } = await portal.mutateAsync({ businessId })
      window.location.assign(url)
    },
  })
}
