import { timeIn, weekdayDateIn } from '@/dates'

// «Tuesday, November 24, 10:00» — a booking's start in the business's zone,
// worded in the app's language, for a question or a toast.
export function bookingWhen(
  startsAt: string,
  timeZone: string,
  language: string,
): string {
  const start = new Date(startsAt)
  return [
    weekdayDateIn(start, timeZone, language, 'long'),
    timeIn(start, timeZone),
  ]
    .filter(Boolean)
    .join(', ')
}
