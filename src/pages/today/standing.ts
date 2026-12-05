import type { AppointmentsControllerList200Item as Appointment } from '@/api/generated.schemas'

export type Standing = 'ended' | 'now' | 'next' | 'later'

// Where each booking of the day (earliest first) stands at `now`: over, on,
// the first one still ahead, or further ahead.
export function standings(bookings: Appointment[], now: Date): Standing[] {
  let nextTaken = false
  return bookings.map((a) => {
    if (
      a.status === 'DONE' ||
      a.status === 'NO_SHOW' ||
      new Date(a.endsAt) <= now
    )
      return 'ended'
    if (new Date(a.startsAt) <= now) return 'now'
    if (nextTaken) return 'later'
    nextTaken = true
    return 'next'
  })
}
