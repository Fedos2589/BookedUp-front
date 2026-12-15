import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { toast } from 'ted-ui/Toast/Toast'
import { Typography } from 'ted-ui/Typography'

import {
  getPublicBookingControllerManagedQueryKey,
  usePublicBookingControllerBusiness,
  usePublicBookingControllerCancel,
  usePublicBookingControllerManaged,
  usePublicBookingControllerMove,
} from '@/api/public-booking/public-booking'
import { ApiError } from '@/apiFetch'
import { PagePending } from '@/pages/PagePending'
import styles from './BookingPage.module.scss'
import { bookingWhen } from './bookingWhen'
import { CancelBooking } from './CancelBooking'
import { CancelledNote } from './CancelledNote'
import { ContactLinks } from './ContactLinks'
import { LoadFailed } from './LoadFailed'
import { ManagedBooking } from './ManagedBooking'
import { MoveBooking } from './MoveBooking'
import { NotifyMe } from '@/pages/book/notify/NotifyMe'
import { useBusinessManifest } from './useBusinessManifest'

const route = getRouteApi('/book/$businessSlug/manage/$token')

// The client's private link: what they booked. No sign-in; the token is the key.
export function ManagePage() {
  const { token, businessSlug } = route.useParams()
  const { t, i18n } = useTranslation()
  const heading = useRef<HTMLHeadingElement>(null)
  const managed = usePublicBookingControllerManaged(token)
  const [moving, setMoving] = useState(false)
  const queryClient = useQueryClient()
  // Whatever the answer, the booking is asked for again: a change refused
  // because the time has passed must show it as it is now (read-only). The
  // callbacks sit on the hooks: they still run if the client has gone back.
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getPublicBookingControllerManagedQueryKey(token),
    })
  const cancel = usePublicBookingControllerCancel({
    mutation: { onSettled: invalidate },
  })
  const move = usePublicBookingControllerMove({
    mutation: {
      onSuccess: (_answer, { data }) => {
        setMoving(false)
        heading.current?.focus()
        const zone = managed.data?.business.timeZone
        if (zone)
          toast(
            t('booking.moved', {
              when: bookingWhen(data.startsAt, zone, i18n.language),
            }),
          )
      },
      onSettled: invalidate,
    },
  })
  // Which channels the business has on; asked once the booking names it.
  const channels = usePublicBookingControllerBusiness(
    managed.data?.business.slug ?? '',
    { query: { enabled: Boolean(managed.data) } },
  )
  useBusinessManifest(managed.data?.business.slug, managed.data?.business.name)

  // 400 is a token of the wrong shape, 404 one nobody holds: both are a dead link.
  if (
    managed.error instanceof ApiError &&
    (managed.error.status === 404 || managed.error.status === 400)
  ) {
    return (
      <main className={styles.page}>
        <Typography variant="h3" component="h1">
          {t('booking.badLink')}
        </Typography>
        <Typography variant="t2" color="grey-500" component="p">
          {t('booking.badLinkHint')}
        </Typography>
        <ActionBar flush>
          <Button
            variant="solid"
            colorScheme="blue"
            size="large"
            fullWidth
            nativeButton={false}
            role="link"
            render={<Link to="/book/$businessSlug" params={{ businessSlug }} />}
          >
            {t('booking.openBookingPage')}
          </Button>
        </ActionBar>
      </main>
    )
  }
  if (managed.isError && !managed.data) {
    return <LoadFailed onRetry={() => void managed.refetch()} />
  }
  if (!managed.data) return <PagePending />

  const { business, booking } = managed.data

  return (
    <main className={styles.page}>
      <Typography variant="t2" color="grey-500" component="p">
        {business.name}
      </Typography>
      <Typography variant="h3" component="h1" tabIndex={-1} ref={heading}>
        {t('booking.manageTitle')}
      </Typography>
      <ManagedBooking booking={booking} timeZone={business.timeZone} />
      {booking.status === 'CANCELLED' && <CancelledNote slug={business.slug} />}
      <ContactLinks contacts={channels.data} />
      {managed.data.canChange &&
        (moving ? (
          <MoveBooking
            slug={business.slug}
            booking={booking}
            onMove={(data) => move.mutateAsync({ token, data })}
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
                onCancel={() => cancel.mutateAsync({ token })}
                isPending={cancel.isPending}
                startsAt={booking.startsAt}
                timeZone={business.timeZone}
              />
            </ActionBar>
            {channels.data && (
              <NotifyMe
                slug={business.slug}
                token={token}
                channels={channels.data.channels}
                notifications={managed.data.notifications}
                pushKey={channels.data.pushKey}
              />
            )}
          </>
        ))}
    </main>
  )
}
