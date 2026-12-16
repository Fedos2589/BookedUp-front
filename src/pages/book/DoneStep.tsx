import { useQuery } from '@tanstack/react-query'
import { Trans, useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { FeaturedIcon } from 'ted-ui/FeaturedIcon/FeaturedIcon'
import { Typography } from 'ted-ui/Typography'
import { RiCheckLine } from '@remixicon/react'

import type {
  PublicBookingControllerBook201,
  PublicBookingControllerBusiness200,
  PublicBookingControllerManaged200Notifications,
} from '@/api/generated.schemas'
import { getPublicBookingControllerManagedQueryOptions } from '@/api/public-booking/public-booking'
import { timeIn, weekdayDateIn } from '@/dates'
import styles from './BookingPage.module.scss'
import { BookingCardLarge } from '@/booking/BookingCardLarge'
import { ShareLink } from '@/share/ShareLink'
import { NotifyMe } from '@/pages/book/notify/NotifyMe'
import { formatPhone } from '@/phone/formatPhone'
import { ContactLinks } from './ContactLinks'
import { useStepHeading } from './useStepHeading'

type Props = {
  booked: PublicBookingControllerBook201
  business: PublicBookingControllerBusiness200
}

// A new booking has nothing on until the client switches something.
const NOTHING_ON: PublicBookingControllerManaged200Notifications = {
  telegram: false,
  whatsapp: false,
  push: [],
  email: null,
}

// Step 4: the booking is made. The manage link cancels or moves it from any
// device; «My bookings» on step 1 does too, but only while the client's
// session lives. So the booking is a card linking to it, and the link can be
// copied or shared.
export function DoneStep({ booked, business }: Props) {
  const { timeZone } = business
  const { t, i18n } = useTranslation()
  const heading = useStepHeading()
  const { booking, manageLink } = booked
  // The token is the link's last segment.
  const token =
    new URL(manageLink).pathname.split('/').filter(Boolean).at(-1) ?? ''
  // Never fetched here: NotifyMe asks for the booking after each switch, and
  // this reads what it put in the cache.
  const managed = useQuery({
    ...getPublicBookingControllerManagedQueryOptions(token),
    enabled: false,
  })
  const start = new Date(booking.startsAt)
  const time = [
    timeIn(start, timeZone),
    timeIn(new Date(booking.endsAt), timeZone),
  ].join('–')

  return (
    <div className={styles.form}>
      <div className={styles.doneHead}>
        <FeaturedIcon color="green" size="m" aria-hidden>
          <RiCheckLine />
        </FeaturedIcon>
        <Typography variant="h3" component="h2" tabIndex={-1} ref={heading}>
          {t('booking.doneTitle')}
        </Typography>
      </div>
      <BookingCardLarge
        day={weekdayDateIn(start, timeZone, i18n.language, 'long') ?? ''}
        time={time}
        who={booking.title ?? booking.staffName}
        footer={
          <Trans
            i18nKey="booking.bookedOn"
            values={{ phone: formatPhone(booked.phone) }}
            components={{ phone: <span className={styles.nowrap} /> }}
          />
        }
      />
      <div className={styles.doneOpen}>
        <Button
          variant="solid"
          colorScheme="outline"
          fullWidth
          href={manageLink}
        >
          {t('booking.openBooking')}
        </Button>
        <Typography variant="t3" color="grey-500" className={styles.doneHint}>
          {t('booking.saveLink')}
        </Typography>
      </div>
      <ShareLink url={manageLink} label={t('booking.linkLabel')} compact />
      <NotifyMe
        slug={business.slug}
        token={token}
        channels={business.channels}
        notifications={managed.data?.notifications ?? NOTHING_ON}
        pushKey={business.pushKey}
      />
      <ContactLinks contacts={business} />
    </div>
  )
}
