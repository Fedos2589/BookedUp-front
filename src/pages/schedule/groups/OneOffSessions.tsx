import { RiDeleteBinLine } from '@remixicon/react'
import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { ConfirmDialog } from 'ted-ui/ConfirmDialog'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import {
  getGroupsControllerSessionsQueryKey,
  useGroupsControllerRemoveSession,
  useGroupsControllerSessions,
} from '@/api/schedule/schedule'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { dateIn } from '@/dates'
import { RowMenu } from '@/menu/RowMenu'
import { BookingsInTheWay } from '@/pages/schedule/BookingsInTheWay'
import { bookingsInTheWay } from '@/pages/schedule/hasBookings'
import { AddButton } from '@/pages/schedule/AddButton'
import styles from '@/pages/schedule/Schedule.module.scss'
import { useNow } from '@/useNow'
import { sessionWhenText } from './groupText'
import { OneOffSessionDialog } from './OneOffSessionDialog'

// Sessions that happen once; the ones already over are not shown.
export function OneOffSessions({ staffId }: { staffId: string }) {
  const { t, i18n } = useTranslation()
  const { id: businessId, timeZone } = useCurrentBusiness()
  const queryClient = useQueryClient()
  const now = useNow()
  const list = useGroupsControllerSessions(businessId, staffId)
  const [adding, setAdding] = useState(false)
  // The «⋯» that opened the confirmation, for it to give focus back to.
  const menuButton = useRef<HTMLElement | null>(null)
  // Where focus goes once the row is gone: its «⋯» is detached by then.
  const addButton = useRef<HTMLButtonElement>(null)
  const [removing, setRemoving] = useState<{ id: string; title: string }>()
  const remove = useGroupsControllerRemoveSession({
    mutation: {
      onSettled: () =>
        queryClient.invalidateQueries({
          queryKey: getGroupsControllerSessionsQueryKey(businessId, staffId),
        }),
    },
  })
  const inTheWay = bookingsInTheWay(remove.error)
  // The day of the session whose delete was refused: where its bookings are.
  const refused = list.data?.find((s) => s.id === remove.variables?.id)
  const removedDay = refused && dateIn(new Date(refused.startsAt), timeZone)
  const coming = list.data?.filter((s) => Date.parse(s.endsAt) > now.getTime())

  return (
    <section className={`${styles.hours} ${styles.block}`}>
      <Typography variant="h5" component="h2">
        {t('schedule.sessions.title')}
      </Typography>
      {list.isPending && (
        <Spinner size="medium" aria-label={t('common.loading')} />
      )}
      {list.isError && !list.data && (
        <div className={styles.failed}>
          <Typography variant="t4" color="red-300" role="alert">
            {t('schedule.sessions.loadFailed')}
          </Typography>
          <Button
            variant="ghost"
            colorScheme="black"
            onClick={() => void list.refetch()}
          >
            {t('common.tryAgain')}
          </Button>
        </div>
      )}
      {coming?.length === 0 && (
        <Typography variant="t4" component="p">
          {t('schedule.sessions.empty')}
        </Typography>
      )}
      <ul className={styles.overrides}>
        {coming?.map((session) => (
          <li key={session.id} className={styles.groupCard}>
            <div className={styles.groupBody}>
              <Typography variant="t1" component="span">
                {session.title}
              </Typography>
              <Typography variant="t3" color="grey-500" component="span">
                {sessionWhenText(session, timeZone, i18n.language)} ·{' '}
                {t('schedule.groups.seats', { count: session.capacity })}
              </Typography>
            </div>
            <RowMenu
              returnFocus={menuButton}
              label={t('schedule.groups.actions', { title: session.title })}
              items={[
                {
                  key: 'delete',
                  label: t('schedule.groups.deleteShort'),
                  icon: <RiDeleteBinLine size={18} aria-hidden />,
                  danger: true,
                  onSelect: () => {
                    remove.reset()
                    setRemoving({ id: session.id, title: session.title })
                  },
                },
              ]}
            />
          </li>
        ))}
      </ul>
      <AddButton ref={addButton} onClick={() => setAdding(true)}>
        {t('schedule.sessions.add')}
      </AddButton>
      {remove.isError &&
        (inTheWay !== undefined ? (
          <BookingsInTheWay count={inTheWay} date={removedDay} />
        ) : (
          <Typography variant="t4" color="red-300" role="alert">
            {t('schedule.sessions.deleteFailed')}
          </Typography>
        ))}
      {adding && (
        <OneOffSessionDialog
          staffId={staffId}
          onClose={() => setAdding(false)}
        />
      )}
      {removing && (
        <ConfirmDialog
          isVisible
          colorScheme="red"
          confirmLabel={t('common.delete')}
          title={t('schedule.sessions.confirmDelete')}
          loading={remove.isPending}
          finalFocus={menuButton}
          onClose={() => setRemoving(undefined)}
          onConfirm={() =>
            remove.mutate(
              { businessId, staffId, id: removing.id },
              {
                onSuccess: () => {
                  menuButton.current = addButton.current
                },
                onSettled: () => setRemoving(undefined),
              },
            )
          }
        >
          {removing.title}
        </ConfirmDialog>
      )}
    </section>
  )
}
