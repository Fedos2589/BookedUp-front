import type { AppointmentsControllerList200Item as Appointment } from '@/api/generated.schemas'
import { dateIn } from '@/dates'

// The bookings that happen on the business's current day, earliest first; a
// cancelled one is not "today's".
export function bookingsOfToday(
  appointments: Appointment[],
  timeZone: string,
  now: Date,
): Appointment[] {
  const today = dateIn(now, timeZone) ?? dateIn(now, 'UTC')
  return appointments
    .filter(
      (a) =>
        a.status !== 'CANCELLED' &&
        (dateIn(new Date(a.startsAt), timeZone) ??
          dateIn(new Date(a.startsAt), 'UTC')) === today,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}
