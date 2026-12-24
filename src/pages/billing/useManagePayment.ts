import { useMutation } from '@tanstack/react-query'

import { useBillingControllerPortal } from '@/api/billing/billing'

// «Manage payment»: Paddle's portal (card, invoices, cancel) is a page of
// theirs, with one sign-in page for everyone (the payer enters the email used
// to pay); the back gives its address. It opens in a new tab so BookedUp stays
// where it was. The tab is opened by the click itself, before the answer: a tab
// opened after a request is taken for a pop-up and blocked (Safari). If the
// browser still refuses, this tab goes there.
export function useManagePayment(businessId: string) {
  const portal = useBillingControllerPortal()
  return useMutation({
    mutationFn: async (tab: Window | null) => {
      try {
        const { url } = await portal.mutateAsync({ businessId })
        if (!tab) return window.location.assign(url)
        // The portal is not ours: it gets no handle back to this page.
        tab.opener = null
        tab.location.href = url
      } catch (error) {
        tab?.close()
        throw error
      }
    },
  })
}
