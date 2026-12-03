import { expect, test } from 'vitest'

import type { AppointmentsControllerList200Item as Appointment } from '@/api/generated.schemas'
import { bookingsOfToday } from './bookingsOfToday'

const booking = (id: string, startsAt: string, status = 'BOOKED') =>
  ({ id, startsAt, status }) as Appointment

// 2026-11-17 12:00 UTC is 19:00 in Bangkok (UTC+7).
const now = new Date('2026-11-17T12:00:00Z')

test("keeps today's bookings on the business's clock, earliest first, without cancelled ones", () => {
  const result = bookingsOfToday(
    [
      booking('late', '2026-11-17T14:00:00Z'), // 21:00 Bangkok
      booking('gone', '2026-11-17T05:00:00Z', 'CANCELLED'),
      booking('early', '2026-11-17T03:00:00Z'), // 10:00 Bangkok
      booking('tomorrow', '2026-11-17T18:00:00Z'), // 01:00 on the 18th Bangkok
      booking('yesterday', '2026-11-16T16:00:00Z'), // 23:00 on the 16th Bangkok
    ],
    'Asia/Bangkok',
    now,
  ).map((a) => a.id)

  expect(result).toEqual(['early', 'late'])
})
