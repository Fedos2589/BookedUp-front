import { RiArrowGoBackLine, RiCalendarCloseLine } from '@remixicon/react'
import { useQueryClient } from '@tanstack/react-query'
import { type ComponentProps, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Modal } from 'ted-ui/Modal'
import { Typography } from 'ted-ui/Typography'

import type { GroupsControllerList200Item } from '@/api/generated.schemas'
import {
  getGroupsControllerListQueryKey,
  useGroupsControllerUncancel,
} from '@/api/schedule/schedule'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { dateIn, dayLabel } from '@/dates'
import styles from '@/pages/schedule/Schedule.module.scss'
import { useNow } from '@/useNow'
import { CancelDateFields } from './CancelDateFields'
import { conflictTitle } from './conflictTitle'
import { useCancelDate } from './useCancelDate'

// The cancelled sessions of a group, which can be restored, and a way to
// cancel another (a step of this same dialog).
export function GroupDates({
  staffId,
  group,
  startCancelling = false,
  finalFocus,
  onClose,
}: {
  staffId: string
  group: GroupsControllerList200Item
  // Opened from «Cancel a lesson»: the question comes first, the list after it.
  startCancelling?: boolean
  finalFocus?: ComponentProps<typeof Modal>['finalFocus']
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const { id: businessId, timeZone } = useCurrentBusiness()
  const queryClient = useQueryClient()
  const [cancelling, setCancelling] = useState(startCancelling)
  const cancelDay = useRef<HTMLButtonElement>(null)
  const question = useCancelDate({
    staffId,
    group,
    onDone: () => setCancelling(false),
  })
  // A zone this browser doesn't know: no way to tell today, so nothing to offer.
  const today = dateIn(useNow(), timeZone)
  const restore = useGroupsControllerUncancel({
    mutation: {
      onSettled: () =>
        queryClient.invalidateQueries({
          queryKey: getGroupsControllerListQueryKey(businessId, staffId),
        }),
    },
  })
  const blocking = conflictTitle(restore.error)
  // The back sends the cancellations from today on, soonest first.
  const cancelled = group.cancellations

  // The question of a cancel is a step of this dialog, not a second one: the same
  // Modal stays, its title, buttons and body change.
  const asking = cancelling && !!today
  const stop = () => {
    question.reset()
    // Opened from «Cancel a lesson»: the list was not asked for, leaving closes.
    if (startCancelling) onClose()
    else setCancelling(false)
  }
  // The button that was pressed is gone with its step: focus goes to what the new
  // step starts with, not to the page behind the dialog.
  useEffect(() => {
    if (asking) question.formRef.current?.querySelector('input')?.focus()
    else cancelDay.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a change of step moves focus
  }, [asking])

  return (
    <Modal
      isVisible
      title={
        asking
          ? t('schedule.groups.cancelTitle')
          : t('schedule.groups.datesTitle', { title: group.title })
      }
      finalFocus={finalFocus}
      onBack={asking ? stop : undefined}
      onClose={asking ? stop : onClose}
      buttons={
        asking
          ? [
              {
                variant: 'ghost',
                colorScheme: 'grey',
                type: 'button',
                children: t('schedule.groups.cancelKeep'),
                onClick: stop,
              },
              {
                variant: 'solid',
                colorScheme: 'blue',
                type: 'submit',
                form: question.formId,
                disabled: !question.date,
                loading: question.cancel.isPending,
                children: t('schedule.groups.cancelSession'),
              },
            ]
          : [
              {
                variant: 'solid',
                colorScheme: 'blue',
                type: 'button',
                children: t('common.close'),
                onClick: onClose,
              },
            ]
      }
    >
      {asking ? (
        <CancelDateFields state={question} group={group} today={today} />
      ) : (
        <div className={styles.hours}>
          {cancelled.length === 0 && (
            <Typography variant="t4" component="p">
              {t('schedule.groups.noCancelled')}
            </Typography>
          )}
          <ul className={styles.overrides}>
            {cancelled.map((date) => {
              const label = dayLabel(date, i18n.language)
              return (
                <li
                  key={date}
                  className={`${styles.groupCard} ${styles.dateRow}`}
                >
                  <Typography variant="t3" component="span">
                    {label}
                  </Typography>
                  <Button
                    type="button"
                    variant="ghost"
                    colorScheme="black"
                    size="small"
                    aria-label={t('schedule.groups.restore', { date: label })}
                    loading={
                      restore.isPending && restore.variables?.date === date
                    }
                    onClick={() =>
                      restore.mutate({
                        businessId,
                        staffId,
                        groupId: group.id,
                        date,
                      })
                    }
                  >
                    <RiArrowGoBackLine size={16} aria-hidden />
                    {t('schedule.groups.restoreShort')}
                  </Button>
                </li>
              )
            })}
          </ul>
          <Button
            ref={cancelDay}
            type="button"
            variant="ghost"
            colorScheme="black"
            size="small"
            disabled={!today}
            onClick={() => {
              restore.reset()
              setCancelling(true)
            }}
          >
            <RiCalendarCloseLine size={16} aria-hidden />
            {t('schedule.groups.cancelDay')}
          </Button>
          {blocking !== undefined ? (
            <Typography variant="t4" color="red-300" role="alert">
              {t('schedule.groups.restoreBlocked', { title: blocking })}
            </Typography>
          ) : (
            restore.isError && (
              <Typography variant="t4" color="red-300" role="alert">
                {t('schedule.groups.restoreFailed')}
              </Typography>
            )
          )}
        </div>
      )}
    </Modal>
  )
}
