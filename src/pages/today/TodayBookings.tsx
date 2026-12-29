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
import { useNow } from '@/useNow'
import { EarlierBookings } from './EarlierBookings'
import { BookingMarks } from './BookingMarks'
import { bookingsOfToday } from './bookingsOfToday'
import { ownBookings } from './ownBookings'
import { type Standing, standings } from './standing'
import styles from './Today.module.scss'

// Today's bookings as cards linking to the calendar's day. A master sees only
// their own, whatever the back sends (as the calendar shows only their column).
export function TodayBookings({ today }: { today: string }) {
  const { t } = useTranslation()
  const now = useNow()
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
      />
    )

  const timeOf = (iso: string) =>
    timeIn(new Date(iso), business.timeZone) ?? '—'
  const masterName = (id: string) => staff.data.find((s) => s.id === id)?.name
  const where = standings(bookings, now)
  // Whose booking it is matters where there are several masters to tell apart;
  // a master sees only their own, and a lone master is obvious.
  // «Obvious» means every booking is the one active master's: an archived
  // master's bookings stay.
  const active = staff.data.filter((s) => !s.archived)
  const lone = active.length === 1 ? active[0].id : undefined
  const namesMaster =
    roleCan(business.role, 'viewAllCalendars') &&
    bookings.some((a) => a.staffId !== lone)
  // What the master set, or else that the time is over: said in words.
  const markOf = (a: (typeof bookings)[number], standing: Standing) =>
    a.status === 'CONFIRMED' || a.status === 'DONE' || a.status === 'NO_SHOW'
      ? t(`today.status.${a.status}`)
      : standing === 'ended'
        ? t('today.ended')
        : undefined
  const row = (a: (typeof bookings)[number], i: number) => (
    <li key={a.id}>
      <BookingCard
        // Word joiners around the dash: the range does not break there.
        title={`${timeOf(a.startsAt)}\u2060–\u2060${timeOf(a.endsAt)}`}
        subtitle={
          <>
            <Typography variant="t3" component="span" color="bw-black">
              {a.clientName}
            </Typography>
            {[
              namesMaster &&
                masterName(a.staffId) &&
                t('today.master', { name: masterName(a.staffId) }),
              markOf(a, where[i]),
            ]
              .filter(Boolean)
              .map((part) => ` · ${part}`)}
          </>
        }
        status={<BookingMarks standing={where[i]} />}
        render={<Link to="/calendar" search={{ view: 'day', date: today }} />}
      />
    </li>
  )
  // What is still to come first (the earliest on top); the finished ones are
  // folded away, unless there is nothing else to show.
  const ahead = bookings.flatMap((a, i) =>
    where[i] === 'ended' ? [] : [row(a, i)],
  )
  const over = bookings.flatMap((a, i) =>
    where[i] === 'ended' ? [row(a, i)] : [],
  )
  if (ahead.length === 0) return <ul className={styles.list}>{over}</ul>
  return (
    <>
      <ul className={styles.list}>{ahead}</ul>
      {over.length > 0 && (
        <EarlierBookings count={over.length}>{over}</EarlierBookings>
      )}
    </>
  )
}
