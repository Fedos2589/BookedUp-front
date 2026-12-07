import { useTranslation } from 'react-i18next'
import { Tag } from 'ted-ui/Tag'

import { STATUS_TONE } from '@/booking/statusTone'
import { timeIn, weekdayDateIn } from '@/dates'
import { BookingCardLarge } from '@/booking/BookingCardLarge'

type Props = {
  booking: {
    startsAt: string
    endsAt: string
    title?: string | null
    staffName: string
    status: 'BOOKED' | 'CONFIRMED' | 'DONE' | 'NO_SHOW' | 'CANCELLED'
  }
  timeZone: string
}

// The booking the manage link or «My bookings» leads to: day, time, who, and
// its status as a tag, in the business's time zone.
export function ManagedBooking({ booking, timeZone }: Props) {
  const { t, i18n } = useTranslation()
  const start = new Date(booking.startsAt)
  return (
    <BookingCardLarge
      day={weekdayDateIn(start, timeZone, i18n.language, 'long') ?? ''}
      time={[
        timeIn(start, timeZone),
        timeIn(new Date(booking.endsAt), timeZone),
      ].join('–')}
      who={booking.title ?? booking.staffName}
      status={
        <Tag
          variant="tinted"
          colorScheme={STATUS_TONE[booking.status]}
          label={t(`booking.manageStatus.${booking.status}`)}
        />
      }
    />
  )
}
