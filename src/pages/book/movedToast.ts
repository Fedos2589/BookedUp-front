import type { TFunction } from 'i18next'
import { toast } from 'ted-ui/Toast/Toast'

import { bookingWhen } from './bookingWhen'

// «Booking moved to …» after a successful move; without the time when this
// browser does not know the business's zone.
export function movedToast(
  t: TFunction,
  startsAt: string,
  timeZone: string,
  language: string,
) {
  const when = bookingWhen(startsAt, timeZone, language)
  toast(when ? t('booking.moved', { when }) : t('booking.movedBare'))
}
