import { keepPreviousData } from '@tanstack/react-query'

import {
  usePublicBookingControllerBusiness,
  usePublicBookingControllerSlots,
} from '@/api/public-booking/public-booking'
import { addDays, dateIn } from '@/dates'
import { useNow } from '@/useNow'

// The business and the free times of all its masters for the days a visitor may book, less the last:
// the back answers 400 to a window over 31 days (to ≤ from + 30) while a visitor may book up to
// today + maxDaysAhead (31), so the last day stays out. Steps 1 and 2 share the one slots request. "Today" is on the business's
// clock; the slots wait for the business to say what it is, and are not asked at all
// when nobody can book (no Telegram, no subscription). A move is not a new
// booking: the back allows it without a subscription, so `moving` asks for the
// times anyway.
export function useBookingData(
  slug: string,
  { moving = false }: { moving?: boolean } = {},
) {
  const business = usePublicBookingControllerBusiness(slug)
  const now = useNow()
  const today = business.data
    ? (dateIn(now, business.data.timeZone) ?? now.toISOString().slice(0, 10))
    : ''
  const slots = usePublicBookingControllerSlots(
    slug,
    {
      from: today,
      to: addDays(today, Math.max((business.data?.maxDaysAhead ?? 0) - 1, 0)),
    },
    {
      query: {
        enabled: Boolean(
          business.data?.clientSignIn && (moving || business.data.bookingOpen),
        ),
        // The window moves at midnight: the old times stay until the new come.
        placeholderData: keepPreviousData,
      },
    },
  )
  return { business, slots, today }
}
