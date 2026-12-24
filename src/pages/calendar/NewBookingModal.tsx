import { type RefObject, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from 'ted-ui/Modal'
import { toast } from 'ted-ui/Toast/Toast'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import { useAppointmentsControllerCreate } from '@/api/appointments/appointments'
import { useClientsControllerCard } from '@/api/clients/clients'
import type {
  SlotsControllerSlots200Item,
  StaffControllerList200Item,
} from '@/api/generated.schemas'
import { PaymentRefusal } from '@/billing/PaymentRefusal'
import { paymentRequiredCode } from '@/billing/paymentRequired'
import { BookingClientFields } from './BookingClientFields'
import {
  chosenSlot,
  clientRefusalKey,
  conflictCode,
  slotKey,
} from './newBooking'
import { SlotCombobox } from './SlotCombobox'
import { useBookingClient } from './useBookingClient'
import styles from './Calendar.module.scss'

type Slot = SlotsControllerSlots200Item

// Books one free hour of a master for a client. `slots` are the free hours of
// the shown range; `initial` is the one that was clicked, if any. A slot taken
// in the meantime keeps the dialog open: `onChanged` reloads the grid under it.
export function NewBookingModal({
  businessId,
  timeZone,
  slots,
  masters,
  initial,
  presetClientId,
  onBooked,
  finalFocus,
  onChanged,
  onClose,
}: {
  businessId: string
  timeZone: string
  slots: Slot[]
  masters: StaffControllerList200Item[]
  initial?: Slot
  // The client the dialog starts with (from the address).
  presetClientId?: string
  // The booking was made: the preset client has had their turn.
  onBooked?: () => void
  finalFocus: RefObject<HTMLElement | null>
  onChanged: () => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const formId = useId()
  const hintId = useId()
  // Chosen by key, found in the current list: a slot taken meanwhile leaves the
  // list and is no longer chosen, instead of being sent again.
  const first = initial ?? slots[0]
  const [chosen, setChosen] = useState(first && slotKey(first))
  const slot = chosenSlot(slots, chosen)
  const booking = useBookingClient()
  // The picker takes its start once, so it waits for the card (a missing one
  // just leaves it empty).
  const preset = useClientsControllerCard(businessId, presetClientId ?? '', {
    query: { enabled: !!presetClientId },
  })
  const create = useAppointmentsControllerCreate({
    mutation: { onSettled: onChanged },
  })

  // The hint is for a client not chosen yet, not for one still being fetched.
  const needsClient = !booking.client && !(presetClientId && preset.isPending)

  return (
    <Modal
      isVisible
      title={t('calendar.new.title')}
      onClose={onClose}
      finalFocus={finalFocus}
      buttons={[
        {
          variant: 'ghost',
          colorScheme: 'grey',
          children: t('calendar.new.cancel'),
          onClick: onClose,
        },
        {
          variant: 'solid',
          colorScheme: 'blue',
          type: 'submit',
          form: formId,
          loading: create.isPending,
          disabled: !slot || !booking.client,
          'aria-describedby': needsClient ? hintId : undefined,
          children: t('calendar.new.submit'),
        },
      ]}
    >
      <form
        id={formId}
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (!slot || !booking.client) return
          create.mutate(
            {
              businessId,
              data: {
                staffId: slot.staffId,
                startsAt: slot.startsAt,
                endsAt: slot.endsAt,
                ...booking.client,
              },
            },
            {
              onSuccess: () => {
                toast(t('calendar.new.created'))
                onBooked?.()
                onClose()
              },
              onError: booking.onRefused,
            },
          )
        }}
      >
        <SlotCombobox
          slots={slots}
          value={slot}
          masters={masters}
          timeZone={timeZone}
          onChange={(next) => setChosen(slotKey(next))}
        />
        {presetClientId && preset.isPending ? (
          <Spinner size="medium" aria-label={t('common.loading')} />
        ) : (
          <BookingClientFields
            state={booking}
            refused={create.error}
            initial={preset.data}
          />
        )}
        {needsClient && (
          <Typography id={hintId} variant="t4" color="grey-500">
            {t('calendar.new.chooseClient')}
          </Typography>
        )}
        {paymentRequiredCode(create.error) ? (
          <PaymentRefusal error={create.error} />
        ) : (
          create.isError &&
          !clientRefusalKey(create.error) && (
            <Typography variant="t4" color="red-300" role="alert">
              {conflictCode(create.error) === 'notFree'
                ? t('calendar.new.notFree')
                : t('calendar.new.saveFailed')}
            </Typography>
          )
        )}
      </form>
    </Modal>
  )
}
