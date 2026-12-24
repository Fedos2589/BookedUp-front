import { useMutation } from '@tanstack/react-query'

import { useBillingControllerPortal } from '@/api/billing/billing'
import { holdUpdate } from '@/pwa/unsavedInput'

// «Manage payment»: Paddle's portal (card, invoices, cancel) is a page of
// theirs, with one sign-in page for everyone (the payer enters the email used
// to pay); the back gives its address. It opens in a new tab so BookedUp stays
// where it was. `open` is called from the click itself: the tab is opened
// before the answer, since a tab opened after a request is taken for a pop-up
// and blocked (Safari). If the browser still refuses, this tab goes there.
// A new app version waits meanwhile: the empty tab hides this page, and a
// reload now would cut the request.
export function useManagePayment(businessId: string) {
  const portal = useBillingControllerPortal()
  const mutation = useMutation({
    mutationFn: async ({
      tab,
      release,
    }: {
      tab: Window | null
      release: () => void
    }) => {
      try {
        const { url } = await portal.mutateAsync({ businessId })
        if (!tab) return window.location.assign(url)
        // The portal is not ours: it gets no handle back to this page.
        tab.opener = null
        tab.location.href = url
      } catch (error) {
        tab?.close()
        throw error
      } finally {
        release()
      }
    },
  })
  return {
    ...mutation,
    open: (options?: { onSuccess?: () => void }) => {
      const release = holdUpdate()
      mutation.mutate({ tab: window.open('', '_blank'), release }, options)
    },
  }
}
