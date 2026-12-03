import { RiCalendarLine } from '@remixicon/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { EmptyState } from 'ted-ui/EmptyState'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import { useMeControllerMeSuspense } from '@/api/account/account'
import { useAppointmentsControllerList } from '@/api/appointments/appointments'
import { useStaffControllerList } from '@/api/staff/staff'
import { BookingCard } from '@/booking/BookingCard'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import { timeIn } from '@/dates'
import { bookingsOfToday } from './bookingsOfToday'
import { ownBookings } from './ownBookings'
import styles from './Today.module.scss'

// Today's bookings as cards linking to the calendar's day. A master sees only
// their own, whatever the back sends (as the calendar shows only their column).
// `onShare` (for those who manage the business) is the empty day's «Share».
export function TodayBookings({
  today,
  onShare,
}: {
  today: string
  onShare?: () => void
}) {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const { data: account } = useMeControllerMeSuspense()
  const staff = useStaffControllerList(business.id)
  const appointments = useAppointmentsControllerList(business.id, {
    from: today,
    to: today,
    includePast: 'true',
  })

  if (
    (appointments.isError && !appointments.data) ||
    (staff.isError && !staff.data)
  )
    return (
      <div className={styles.failed}>
        <Typography variant="t4" color="red-300" role="alert">
          {t('today.loadFailed')}
        </Typography>
        <Button
          variant="ghost"
          colorScheme="black"
          onClick={() => {
            void appointments.refetch()
            void staff.refetch()
          }}
        >
          {t('common.tryAgain')}
        </Button>
      </div>
    )
  if (!appointments.data || !staff.data)
    return <Spinner size="medium" aria-label={t('common.loading')} />

  const bookings = bookingsOfToday(
    ownBookings(
      appointments.data,
      roleCan(business.role, 'viewAllCalendars'),
      staff.data,
      account.user.id,
    ),
    business.timeZone,
    today,
  )

  if (bookings.length === 0)
    return (
      <EmptyState
        icon={<RiCalendarLine />}
        headingLevel={2}
        title={t('today.empty')}
      >
        {onShare && (
          <Button variant="solid" colorScheme="blue" onClick={onShare}>
            {t('today.share')}
          </Button>
        )}
      </EmptyState>
    )

  const timeOf = (iso: string) =>
    timeIn(new Date(iso), business.timeZone) ?? '—'
  const masterName = (id: string) => staff.data.find((s) => s.id === id)?.name
  return (
    <ul className={styles.list}>
      {bookings.map((a) => (
        <li key={a.id}>
          <BookingCard
            title={`${timeOf(a.startsAt)}–${timeOf(a.endsAt)}`}
            subtitle={[a.clientName, masterName(a.staffId)]
              .filter(Boolean)
              .join(' · ')}
            render={
              <Link to="/calendar" search={{ view: 'day', date: today }} />
            }
          />
        </li>
      ))}
    </ul>
  )
}
