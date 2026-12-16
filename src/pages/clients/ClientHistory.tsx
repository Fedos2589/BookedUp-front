import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Tag } from 'ted-ui/Tag'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import { useStaffControllerList } from '@/api/staff/staff'
import { BookingCard } from '@/booking/BookingCard'
import { STATUS_TONE } from '@/booking/statusTone'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { dateIn, dateTimeIn } from '@/dates'
import styles from './Clients.module.scss'
import { rowsOf } from './paging'
import { useClientHistory } from './useClientHistory'

// The client's bookings, newest first, with when (in the business's time
// zone), whose and the status; «Show more» while there are more.
export function ClientHistory({ clientId }: { clientId: string }) {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()
  const history = useClientHistory(business.id, clientId)
  const staff = useStaffControllerList(business.id)
  const masterName = (id: string) =>
    staff.data?.find((s) => s.id === id)?.name ?? '—'

  if (history.isPending)
    return <Spinner size="medium" aria-label={t('common.loading')} />
  if (history.isError)
    return (
      <div className={styles.failed}>
        <Typography variant="t4" color="red-300" role="alert">
          {t('clients.history.loadFailed')}
        </Typography>
        <Button
          variant="ghost"
          colorScheme="black"
          loading={history.isFetching}
          onClick={() => void history.refetch()}
        >
          {t('common.tryAgain')}
        </Button>
      </div>
    )

  const items = rowsOf(history.data.pages)
  if (items.length === 0)
    return (
      <Typography variant="t3" color="grey-400">
        {t('clients.history.empty')}
      </Typography>
    )

  return (
    <>
      <ul className={styles.cards} aria-label={t('clients.history.title')}>
        {items.map((booking) => (
          <li key={booking.id}>
            <BookingCard
              render={
                booking.status === 'CANCELLED' ? undefined : (
                  <Link
                    to="/calendar"
                    search={{
                      date: dateIn(
                        new Date(booking.startsAt),
                        business.timeZone,
                      ),
                      staffId: booking.staffId,
                      booking: booking.id,
                    }}
                  />
                )
              }
              title={
                dateTimeIn(
                  new Date(booking.startsAt),
                  business.timeZone,
                  i18n.language,
                ) ?? booking.startsAt
              }
              subtitle={t('clients.history.master', {
                name: masterName(booking.staffId),
              })}
              status={
                <Tag
                  variant="tinted"
                  colorScheme={STATUS_TONE[booking.status]}
                  label={t(`calendar.booking.status.${booking.status}`)}
                />
              }
            />
          </li>
        ))}
      </ul>
      {history.hasNextPage && (
        <Button
          variant="ghost"
          colorScheme="black"
          loading={history.isFetchingNextPage}
          onClick={() => void history.fetchNextPage()}
        >
          {t('clients.showMore')}
        </Button>
      )}
    </>
  )
}
