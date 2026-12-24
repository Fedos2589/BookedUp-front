import { useEffect, useState } from 'react'

import type { BillingControllerDescribe200Subscription } from '@/api/generated.schemas'

const EVERY_MS = 3000
const GIVE_UP_MS = 60_000

type Target = { plan: string; interval: string }

// After «Switch» the back has asked Paddle, and the new plan reaches it by
// webhook, which may lag. `start` opens the wait: ask for the billing state
// every 3 s until the subscription shows the plan, for at most a minute. Each
// start is its own wait, so a late one does not make the next look late. The
// asking is the page's own work, so a failed read does not touch the dialog,
// which has long been closed.
export function useSwitchWait(
  subscription: BillingControllerDescribe200Subscription | undefined,
  refetch: (options: { cancelRefetch: boolean }) => unknown,
) {
  const [wait, setWait] = useState<{ target: Target; late: boolean }>()
  const done =
    !!wait &&
    subscription?.plan === wait.target.plan &&
    subscription.interval === wait.target.interval
  const phase = !wait || done ? 'idle' : wait.late ? 'late' : 'waiting'

  // The wait is over once the plan shows: a later change of the subscription
  // (another tab) must not open it again.
  if (done) setWait(undefined)

  useEffect(() => {
    if (phase !== 'waiting') return
    // A slow answer must not be thrown away by the next ask.
    const poll = setInterval(() => refetch({ cancelRefetch: false }), EVERY_MS)
    const giveUp = setTimeout(
      () => setWait((now) => now && { ...now, late: true }),
      GIVE_UP_MS,
    )
    return () => {
      clearInterval(poll)
      clearTimeout(giveUp)
    }
  }, [phase, refetch])

  return {
    phase: phase as 'idle' | 'waiting' | 'late',
    start: (target: Target) => setWait({ target, late: false }),
  }
}
