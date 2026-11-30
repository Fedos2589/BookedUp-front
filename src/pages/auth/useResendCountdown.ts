import { useEffect, useState } from 'react'

// The back sends nothing to a repeat request inside a minute (and still
// answers 204), so «Send again» waits that minute instead of clicking into silence.
const WAIT_SECONDS = 60

// Seconds left until the next request is worth sending; 0 = now.
export function useResendCountdown(sentAt: number) {
  const [now, setNow] = useState(Date.now)
  const left = Math.max(0, WAIT_SECONDS - Math.floor((now - sentAt) / 1000))

  const waiting = left > 0
  useEffect(() => {
    if (!waiting) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [waiting])

  return left
}
