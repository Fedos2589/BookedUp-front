import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useMeControllerMeSuspense } from '@/api/account/account'
import { useStaffControllerList } from '@/api/staff/staff'
import { BookingLinkCard } from '@/business/BookingLinkCard'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import { mastersOf } from '@/pages/calendar/calendarMasters'
import styles from '@/pages/cabinet/Cabinet.module.scss'
import { dateIn, weekdayDateIn } from '@/dates'
import { useNow } from '@/useNow'
import { OwnHoursCard } from './OwnHoursCard'
import { SetupSteps } from './SetupSteps'
import { TodayBookings } from './TodayBookings'
import { useSetupState } from './useSetupState'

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
  const { data: account } = useMeControllerMeSuspense()
  const staff = useStaffControllerList(business.id)
  // The calendar has no dialog without a master to book with.
  const canBook =
    mastersOf(staff.data ?? [], business.role, account.user.id).length > 0
  const setup = useSetupState(business, staff.data, account.user.id, manages)

  return (
    <main className={styles.page}>
      <Typography variant="t2" component="p" color="grey-500">
        {business.name}
      </Typography>
      <Typography variant="h3" component="h1">
        {t('today.title', { day })}
      </Typography>
      <TodayBookings today={today} />
      {canBook && (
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
      )}
      {setup.kind === 'steps' && <SetupSteps {...setup} />}
      {setup.kind === 'ownHours' && <OwnHoursCard />}
      {manages && setup.kind === 'ready' && (
        <BookingLinkCard slug={business.slug} compact />
      )}
    </main>
  )
}
