import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import { useMeControllerMeSuspense } from '@/api/account/account'
import { useAppointmentsControllerList } from '@/api/appointments/appointments'
import { useStaffControllerList } from '@/api/staff/staff'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import { dateIn } from '@/dates'
import { useNow } from '@/useNow'
import { mastersOf } from './calendarMasters'
import { defaultMaster, weekDates } from './calendarSearch'
import { CalendarGrid } from './CalendarGrid'
import { CalendarHeader } from './CalendarHeader'
import styles from './Calendar.module.scss'

const route = getRouteApi('/cabinet/calendar')

// The bookings of the business, a day (a column per master) or a week (one
// master). A master is shown their own column only, whatever the address says.
export function CalendarPage() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const { data: account } = useMeControllerMeSuspense()
  const search = route.useSearch()
  const view = search.view ?? 'day'
  const staff = useStaffControllerList(business.id)

  const now = useNow()
  const today = dateIn(now, business.timeZone) ?? dateIn(now, 'UTC')!
  const date = search.date ?? today
  // Everyone's bookings of the days on screen, to know which archived masters
  // still have some. In the day view it is the grid's own request.
  const dates = view === 'week' ? weekDates(date) : [date]
  const bookings = useAppointmentsControllerList(business.id, {
    from: dates[0],
    to: dates[dates.length - 1],
    includePast: 'true',
  })
  const masters = mastersOf(
    staff.data ?? [],
    business.role,
    account.user.id,
    new Set(bookings.data?.map((b) => b.staffId)),
  )
  const master =
    masters.find((s) => s.id === search.staffId) ??
    defaultMaster(masters, account.user.id)

  return (
    <main className={styles.page}>
      <Typography variant="h3" component="h1">
        {t('calendar.title')}
      </Typography>
      {staff.isPending && (
        <Spinner size="medium" aria-label={t('common.loading')} />
      )}
      {staff.isError && !staff.data && (
        <div className={styles.failed}>
          <Typography variant="t4" color="red-300" role="alert">
            {t('calendar.loadFailed')}
          </Typography>
          <Button
            variant="ghost"
            colorScheme="black"
            onClick={() => void staff.refetch()}
          >
            {t('common.tryAgain')}
          </Button>
        </div>
      )}
      {staff.data && !master && !bookings.isPending && (
        <>
          {/* Other days may hold an archived master's bookings. */}
          {staff.data.some((s) => s.archived) && (
            <CalendarHeader
              view={view}
              date={date}
              today={today}
              masters={masters}
              master={master}
              oneMaster={false}
              action={null}
            />
          )}
          <Typography variant="t3" component="p">
            {t(
              roleCan(business.role, 'viewAllCalendars')
                ? 'calendar.noMasters'
                : 'calendar.noMastersAskOwner',
            )}
          </Typography>
        </>
      )}
      {staff.data && master && (
        <CalendarGrid
          businessId={business.id}
          timeZone={business.timeZone}
          view={view}
          date={date}
          today={today}
          masters={masters}
          master={master}
          openNewBooking={search.newBooking}
          presetClientId={search.clientId}
          openBooking={search.booking}
        />
      )}
    </main>
  )
}
