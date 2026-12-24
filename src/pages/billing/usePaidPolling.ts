import { useNavigate } from '@tanstack/react-router'
import { useEffect, useReducer, useState } from 'react'

import { onPaddleEvent } from '@/billing/paddle'
import { clearPaid, isPaid, markPaid } from '@/billing/paidMark'

const EVERY_MS = 3000
const GIVE_UP_MS = 60_000

// After Paddle's checkout returns with ?paid=1 the plan turns on when the
// webhook arrives, which may lag: ask for the billing state every 3 s until it
// is `active`, for at most a minute. `?paid` stays in the address until the
// plan is there: a reload (the late text may be followed by one) still knows
// that a payment went through and must not offer a second one.
export function usePaidPolling({
  businessId,
  paid,
  active,
  refetch,
}: {
  businessId: string
  paid: boolean
  active: boolean
  refetch: (options: { cancelRefetch: boolean }) => unknown
}): 'idle' | 'waiting' | 'late' {
  const navigate = useNavigate({ from: '/billing' })
  const [gaveUp, setGaveUp] = useState(false)
  // The mark lives in the storage; the event only asks for another render.
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const marked = paid || isPaid(businessId)
  const phase = !marked || active ? 'idle' : gaveUp ? 'late' : 'waiting'

  useEffect(() => {
    if (paid) markPaid(businessId)
  }, [paid, businessId])

  useEffect(
    () =>
      onPaddleEvent(({ name }) => {
        if (name !== 'checkout.completed') return
        markPaid(businessId)
        rerender()
      }),
    [businessId],
  )

  useEffect(() => {
    if (active) clearPaid(businessId)
  }, [active, businessId])

  useEffect(() => {
    if (phase !== 'waiting') return
    // A slow answer must not be thrown away by the next ask.
    const poll = setInterval(() => refetch({ cancelRefetch: false }), EVERY_MS)
    const giveUp = setTimeout(() => setGaveUp(true), GIVE_UP_MS)
    return () => {
      clearInterval(poll)
      clearTimeout(giveUp)
    }
  }, [phase, refetch])

  useEffect(() => {
    if (paid && active) void navigate({ search: {}, replace: true })
  }, [paid, active, navigate])

  return phase
}
