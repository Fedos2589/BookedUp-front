import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

const EVERY_MS = 3000
const GIVE_UP_MS = 60_000

// After Paddle's checkout returns with ?paid=1 the plan turns on when the
// webhook arrives, which may lag: ask for the billing state every 3 s until it
// is `active`, for at most a minute. `?paid` leaves the address once it is
// answered, so a reload does not start it again.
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
  // Whether this visit came back from the checkout: the address forgets it.
  const [cameBack] = useState(paid)
  const [gaveUp, setGaveUp] = useState(false)
  const phase = !cameBack || active ? 'idle' : gaveUp ? 'late' : 'waiting'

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
    if (paid && phase !== 'waiting')
      void navigate({ search: {}, replace: true })
  }, [paid, phase, navigate])

  return phase
}
