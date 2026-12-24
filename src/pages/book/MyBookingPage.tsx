import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import {
  getPublicBookingControllerMyBookingsQueryKey,
  usePublicBookingControllerBusiness,
  usePublicBookingControllerCancelMine,
  usePublicBookingControllerMoveMine,
  usePublicBookingControllerMyBookings,
} from '@/api/public-booking/public-booking'
import { ApiError } from '@/apiFetch'
import { PagePending } from '@/pages/PagePending'
import styles from './BookingPage.module.scss'
import { BookScreen } from './BookScreen'
import { refusalOf } from './bookRefusal'
import { CancelBooking } from './CancelBooking'
import { CancelledNote } from './CancelledNote'
import { ContactLinks } from './ContactLinks'
import { ConfirmPhone } from './ConfirmPhone'
import { LoadFailed } from './LoadFailed'
import { ManagedBooking } from './ManagedBooking'
import { MoveBooking } from './MoveBooking'
import { movedToast } from './movedToast'
import { NoSuchPage } from './NoSuchPage'
import { OnlineBookingOff } from './OnlineBookingOff'
import { ToBookingPage } from './ToBookingPage'
import { useBusinessManifest } from './useBusinessManifest'
import { useClientSession } from './useClientSession'

const route = getRouteApi('/book/$businessSlug/my/$bookingId')

// One booking of the signed-in client: the item comes from their list (there is
// no GET by id). Without a session the phone is confirmed first.
export function MyBookingPage() {
  const { businessSlug: slug, bookingId } = route.useParams()
  const { t, i18n } = useTranslation()
  const heading = useRef<HTMLHeadingElement>(null)
  const session = useClientSession()
  const business = usePublicBookingControllerBusiness(slug)
  const mine = usePublicBookingControllerMyBookings(slug, {
    query: { enabled: session.phone !== null },
  })
  const [moving, setMoving] = useState(false)
  const queryClient = useQueryClient()
  // Whatever the answer, the list is asked for again: a change refused because
  // the time has passed must show the booking as it is now.
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getPublicBookingControllerMyBookingsQueryKey(slug),
    })
  // The session ended meanwhile (another tab, the cookie's term): ask for it
  // again, the phone is then gone and the page asks to confirm it.
  const lostSession = (error: unknown) => {
    if (refusalOf(error).kind === 'signIn') void session.refresh()
  }
  const cancel = usePublicBookingControllerCancelMine({
    mutation: {
      onSuccess: () => heading.current?.focus(),
      onSettled: invalidate,
      onError: lostSession,
    },
  })
  const move = usePublicBookingControllerMoveMine({
    mutation: {
      onSuccess: (_answer, { data }) => {
        setMoving(false)
        heading.current?.focus()
        const zone = business.data?.timeZone
        if (zone) movedToast(t, data.startsAt, zone, i18n.language)
      },
      onSettled: invalidate,
      onError: lostSession,
    },
  })
  const listFailed = useEffectEvent(lostSession)
  useEffect(() => {
    if (mine.error) listFailed(mine.error)
  }, [mine.error])
  useBusinessManifest(slug, business.data?.name)

  if (business.error instanceof ApiError && business.error.status === 404) {
    return <NoSuchPage />
  }
  if (business.isError && !business.data) {
    return <LoadFailed onRetry={() => void business.refetch()} />
  }
  if (session.isLoading || !business.data) return <PagePending />

  if (session.phone === null) {
    return (
      <BookScreen businessName={business.data.name}>
        <Typography variant="t2" color="grey-500" component="h1">
          {business.data.name}
        </Typography>
        {business.data.clientSignIn ? (
          <>
            <Typography variant="h3" component="h2">
              {t('booking.confirmPhoneTitle')}
            </Typography>
            <Typography variant="t3" color="grey-500" component="p">
              {t('booking.confirmPhoneReason')}
            </Typography>
            <ConfirmPhone
              contacts={business.data}
              onConfirmed={async () => {
                const { data } = await session.refresh()
                return Boolean(data?.phone)
              }}
            />
          </>
        ) : (
          <OnlineBookingOff contacts={business.data} />
        )}
      </BookScreen>
    )
  }
  // The session is being asked for again (its end is the list's 401).
  if (mine.isError && refusalOf(mine.error).kind === 'signIn')
    return <PagePending />
  if (mine.isError && !mine.data) {
    return <LoadFailed onRetry={() => void mine.refetch()} />
  }
  if (!mine.data) return <PagePending />

  // A cancelled booking is no longer in the list: its own answer is shown.
  const booking =
    mine.data.bookings.find((b) => b.id === bookingId) ??
    (cancel.data?.id === bookingId ? cancel.data : undefined)
  if (!booking) {
    return (
      <BookScreen businessName={business.data.name}>
        <Typography variant="h3" component="h1">
          {t('booking.notMine')}
        </Typography>
        <ToBookingPage slug={slug} label={t('booking.toBooking')} />
      </BookScreen>
    )
  }

  const { timeZone } = business.data
  // The way back sits in the page's action bar; a cancelled booking has «Book
  // again» for it, and a booking that can change has it in the bar above.
  const allMine = (
    <Button
      variant="ghost"
      colorScheme="grey"
      fullWidth
      nativeButton={false}
      role="link"
      render={<Link to="/book/$businessSlug" params={{ businessSlug: slug }} />}
    >
      {t('booking.allMine')}
    </Button>
  )

  return (
    <BookScreen businessName={business.data.name}>
      <Typography variant="t2" color="grey-500" component="p">
        {business.data.name}
      </Typography>
      <Typography variant="h3" component="h1" tabIndex={-1} ref={heading}>
        {t('booking.manageTitle')}
      </Typography>
      <ManagedBooking booking={booking} timeZone={timeZone} />
      {booking.status === 'CANCELLED' && <CancelledNote slug={slug} />}
      <ContactLinks contacts={business.data} />
      {booking.canChange &&
        (moving ? (
          <MoveBooking
            slug={slug}
            booking={booking}
            onMove={(data) => move.mutateAsync({ slug, id: booking.id, data })}
            isPending={move.isPending}
            onBack={() => setMoving(false)}
          />
        ) : (
          <>
            <ActionBar row flush>
              <Button
                variant="solid"
                colorScheme="blue"
                fullWidth
                className={styles.half}
                onClick={() => setMoving(true)}
              >
                {t('booking.changeTime')}
              </Button>
              <CancelBooking
                onCancel={() => cancel.mutateAsync({ slug, id: booking.id })}
                isPending={cancel.isPending}
                startsAt={booking.startsAt}
                timeZone={timeZone}
              />
              {allMine}
            </ActionBar>
          </>
        ))}
      {!booking.canChange && booking.status !== 'CANCELLED' && (
        <ActionBar flush>{allMine}</ActionBar>
      )}
    </BookScreen>
  )
}
