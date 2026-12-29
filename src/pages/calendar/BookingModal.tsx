import {
  RiCalendarCloseLine,
  RiCalendarEventLine,
  RiPhoneLine,
} from '@remixicon/react'
import { type RefObject, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Modal } from 'ted-ui/Modal'
import { Tag } from 'ted-ui/Tag'
import { toast } from 'ted-ui/Toast/Toast'
import { Typography } from 'ted-ui/Typography'

import { useAppointmentsControllerChangeStatus } from '@/api/appointments/appointments'
import type {
  AppointmentsControllerChangeStatusBodyStatus as Status,
  AppointmentsControllerList200Item as Appointment,
  StaffControllerList200Item,
} from '@/api/generated.schemas'
import { ApiError } from '@/apiFetch'
import { BookingCardLarge } from '@/booking/BookingCardLarge'
import { ClientLinkCard } from '@/booking/ClientLinkCard'
import { STATUS_TONE } from '@/booking/statusTone'
import { timeIn, weekdayDateIn } from '@/dates'
import { formatPhone } from '@/phone/formatPhone'
import styles from './Calendar.module.scss'
import { seatMeetingItemId } from './meetingOf'
import { MoveFields } from './MoveFields'
import { canMove, statusMoves } from './statusMoves'
import { useMoveBooking } from './useMoveBooking'

type Step = 'details' | 'move' | 'cancel'

// One booking of the hours: who, when, in what status, and the moves the back
// allows from it. One dialog for all of it — the details, the move and the
// question of a cancel are its steps, so no dialog is opened over another and «Back» from the
// move keeps the day and the hour. `onChanged` reloads the grid under the
// dialog, slots too — a no-show or a cancel frees the master's time.
export function BookingModal({
  businessId,
  timeZone,
  booking,
  masters,
  started,
  finalFocus,
  onChanged,
  onClose,
}: {
  businessId: string
  timeZone: string
  booking: Appointment
  masters: StaffControllerList200Item[]
  started: boolean
  finalFocus: RefObject<HTMLElement | null>
  onChanged: () => void
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const formId = useId()
  const [step, setStep] = useState<Step>('details')
  const change = useAppointmentsControllerChangeStatus({
    mutation: { onSettled: onChanged },
  })
  const moving = useMoveBooking({
    businessId,
    timeZone,
    booking,
    masters,
    active: step === 'move',
    onChanged,
    onMoved: onClose,
  })
  const moveTo = (status: Status, then?: () => void) =>
    change.mutate(
      { businessId, appointmentId: booking.id, data: { status } },
      { onSuccess: then },
    )
  // A status change and a move on the same booking never run side by side.
  const busy = change.isPending || moving.move.isPending
  const moves = statusMoves(booking.status, started)
  const refused =
    change.error instanceof ApiError && change.error.status === 409
  // Shown on the details and on the question of a cancel: both can fail.
  const failure = change.isError && (
    <Typography variant="t4" color="red-300" role="alert">
      {refused ? t('calendar.booking.changed') : t('calendar.booking.failed')}
    </Typography>
  )

  if (step === 'move') {
    return (
      <Modal
        isVisible
        title={t('calendar.move.title')}
        subtitle={booking.clientName}
        onClose={onClose}
        finalFocus={finalFocus}
        buttons={[
          {
            variant: 'ghost',
            colorScheme: 'grey',
            children: t('calendar.move.back'),
            disabled: moving.move.isPending,
            onClick: () => setStep('details'),
          },
          {
            variant: 'solid',
            colorScheme: 'blue',
            type: 'submit',
            form: formId,
            loading: moving.move.isPending,
            disabled: !moving.slot,
            children: t('calendar.move.submit'),
          },
        ]}
      >
        <MoveFields
          formId={formId}
          state={moving}
          masters={masters}
          timeZone={timeZone}
        />
      </Modal>
    )
  }

  if (step === 'cancel') {
    return (
      <Modal
        isVisible
        role="alertdialog"
        title={t('calendar.booking.cancelTitle')}
        subtitle={booking.clientName}
        onClose={() => setStep('details')}
        finalFocus={finalFocus}
        buttons={[
          {
            variant: 'ghost',
            colorScheme: 'grey',
            children: t('calendar.booking.keep'),
            onClick: () => setStep('details'),
          },
          {
            variant: 'solid',
            colorScheme: 'red',
            loading: change.isPending,
            children: t('calendar.booking.cancelConfirm'),
            onClick: () =>
              moveTo('CANCELLED', () => {
                toast(t('calendar.booking.cancelledToast'))
                onClose()
              }),
          },
        ]}
      >
        <Typography variant="t3" color="grey-500">
          {t('calendar.booking.cancelNote')}
        </Typography>
        {failure}
      </Modal>
    )
  }

  const statusButton = (status: (typeof moves)[number]) =>
    status === 'CANCELLED'
      ? {
          variant: 'ghost' as const,
          colorScheme: 'red' as const,
          children: (
            <>
              <RiCalendarCloseLine size={16} aria-hidden />
              {t('calendar.booking.move.CANCELLED')}
            </>
          ),
          disabled: busy,
          onClick: () => setStep('cancel'),
        }
      : {
          variant: 'solid' as const,
          colorScheme: 'blue' as const,
          loading: change.isPending && change.variables?.data.status === status,
          disabled: busy,
          children: t(`calendar.booking.move.${status}`),
          onClick: () => moveTo(status),
        }
  // The footer of a phone holds Close and one main action: «done» once the
  // booking has started, otherwise «confirm». The other moves sit in the body.
  const main = moves.includes('DONE')
    ? 'DONE'
    : moves.includes('CONFIRMED')
      ? 'CONFIRMED'
      : undefined
  const others = moves.filter(
    (status) => status !== main && status !== 'CANCELLED',
  )
  const starts = new Date(booking.startsAt)

  return (
    <Modal
      isVisible
      title={t('calendar.booking.title')}
      onClose={onClose}
      finalFocus={finalFocus}
      buttons={[
        {
          variant: 'ghost',
          colorScheme: 'grey',
          children: t('calendar.booking.close'),
          onClick: onClose,
        },
        ...(main ? [statusButton(main)] : []),
      ]}
    >
      <div className={styles.stack}>
        <BookingCardLarge
          day={weekdayDateIn(starts, timeZone, i18n.language, 'long') ?? ''}
          time={[
            timeIn(starts, timeZone),
            timeIn(new Date(booking.endsAt), timeZone),
          ].join('–')}
          who={masters.find((master) => master.id === booking.staffId)?.name}
          status={
            <span role="status">
              <Tag
                variant="tinted"
                colorScheme={STATUS_TONE[booking.status]}
                label={t(`calendar.booking.status.${booking.status}`)}
              />
            </span>
          }
        />
        <ClientLinkCard
          clientId={booking.clientId}
          name={booking.clientName}
          subtitle={formatPhone(booking.clientPhone)}
        />
        {booking.note && (
          <Typography variant="t3" color="grey-500">
            {t('calendar.booking.note')}: {booking.note}
          </Typography>
        )}
        <div className={styles.actions}>
          <Button
            variant="ghost"
            colorScheme="black"
            href={`tel:${booking.clientPhone}`}
          >
            <RiPhoneLine size={16} aria-hidden />
            {t('calendar.booking.call')}
          </Button>
          {/* A seat is not moved to a free hour: it would stop being one. */}
          {canMove(booking.status) && !seatMeetingItemId(booking) && (
            <Button
              variant="ghost"
              colorScheme="black"
              disabled={busy}
              onClick={() => setStep('move')}
            >
              <RiCalendarEventLine size={16} aria-hidden />
              {t('calendar.booking.moveAction')}
            </Button>
          )}
          {others.map((status) => (
            <Button key={status} {...statusButton(status)} variant="ghost" />
          ))}
          {moves.includes('CANCELLED') && (
            <Button {...statusButton('CANCELLED')} />
          )}
        </div>
        {failure}
      </div>
    </Modal>
  )
}
