import type { AppointmentsControllerList200Item as Appointment } from '@/api/generated.schemas'
import { dateIn } from '@/dates'

// The bookings that happen on the calendar day `today` (the business's clock),
// earliest first; a cancelled one is not "today's".
export function bookingsOfToday(
  appointments: Appointment[],
  timeZone: string,
  today: string,
): Appointment[] {
  return appointments
    .filter(
      (a) =>
        a.status !== 'CANCELLED' &&
        (dateIn(new Date(a.startsAt), timeZone) ??
          dateIn(new Date(a.startsAt), 'UTC')) === today,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}
