import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

const EVERY_MS = 3000
const GIVE_UP_MS = 60_000

// After Paddle's checkout returns with ?paid=1 the plan turns on when the
// webhook arrives, which may lag: ask for the billing state every 3 s until it
// is `active`, for at most a minute. `?paid` stays in the address until the
// plan is there: a reload (the late text may be followed by one) still knows
// that a payment went through and must not offer a second one.
export function usePaidPolling({
  paid,
  active,
  refetch,
}: {
  paid: boolean
  active: boolean
  refetch: (options: { cancelRefetch: boolean }) => unknown
}): 'idle' | 'waiting' | 'late' {
  const navigate = useNavigate({ from: '/billing' })
  const [gaveUp, setGaveUp] = useState(false)
  const phase = !paid || active ? 'idle' : gaveUp ? 'late' : 'waiting'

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
