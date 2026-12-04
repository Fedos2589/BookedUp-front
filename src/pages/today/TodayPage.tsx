import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { BookingLinkCard } from '@/business/BookingLinkCard'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import styles from '@/pages/cabinet/Cabinet.module.scss'
import { dateIn, weekdayDateIn } from '@/dates'
import { useNow } from '@/useNow'
import { TodayBookings } from './TodayBookings'

// The cabinet's home: today's bookings on the business's clock, and for those
// who manage the business, the address to give clients.
export function TodayPage() {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()
  const now = useNow()
  const day =
    weekdayDateIn(now, business.timeZone, i18n.language, 'short') ??
    weekdayDateIn(now, 'UTC', i18n.language, 'short')!
  const today = dateIn(now, business.timeZone) ?? dateIn(now, 'UTC')!
  const manages = roleCan(business.role, 'viewSettings')
  const copyLink = useRef<HTMLButtonElement>(null)
  // The empty day's «Share»: take the eye to the card's «Copy link».
  const showShare = () => {
    copyLink.current?.scrollIntoView({ block: 'center' })
    copyLink.current?.focus()
  }

  return (
    <main className={styles.page}>
      <Typography variant="t2" component="p" color="grey-500">
        {business.name}
      </Typography>
      <Typography variant="h3" component="h1">
        {t('today.title', { day })}
      </Typography>
      <TodayBookings today={today} onShare={manages ? showShare : undefined} />
      <Button
        variant="solid"
        colorScheme="blue"
        nativeButton={false}
        fullWidth
        render={
          <Link
            to="/calendar"
            search={{ view: 'day', date: today, newBooking: true }}
          />
        }
      >
        {t('calendar.new.button')}
      </Button>
      {manages && (
        <BookingLinkCard slug={business.slug} copyRef={copyLink} compact />
      )}
    </main>
  )
}
