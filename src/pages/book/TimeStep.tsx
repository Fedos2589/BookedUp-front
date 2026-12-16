import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { SlotPicker } from 'ted-ui/SlotPicker'
import { Typography } from 'ted-ui/Typography'

import type {
  PublicBookingControllerBusiness200,
  PublicBookingControllerSlots200Item,
} from '@/api/generated.schemas'
import { zoneNameIn } from '@/dates'
import { useStepHeading } from './useStepHeading'
import { ContactLinks } from './ContactLinks'
import { hasContacts } from './contacts'
import { slotsForPicker, type PickerSlot } from './slotsForPicker'

type Props = {
  business: PublicBookingControllerBusiness200
  slots: PublicBookingControllerSlots200Item[]
  today: string
  staff: string
  day: string | undefined
  slot: string | undefined
  onChange: (choice: { day: string; slot: string | undefined }) => void
  onContinue: () => void
  // Shows that the time the client had chosen was just taken.
  taken: boolean
  // The button under the times; «Continue» unless the step ends in something else.
  actionLabel?: string
  actionLoading?: boolean
  // A text under the times when the step's action failed (a locale key's text).
  failure?: string
  // The step's heading; «Choose a day and a time» when the master is fixed.
  title?: string
  // Under the heading, above the times: the client's bookings, the master field.
  before?: ReactNode
  // A second way out beside the button («Back»): in one row on desktop,
  // under it on a phone.
  secondary?: ReactNode
}

// Step 2: a day and a time. The first day with a free time is chosen until
// the client picks one.
export function TimeStep({
  business,
  slots,
  today,
  staff,
  day,
  slot,
  onChange,
  onContinue,
  taken,
  actionLabel,
  actionLoading,
  failure,
  title,
  before,
  secondary,
}: Props) {
  const { t, i18n } = useTranslation()
  const heading = useStepHeading()

  const days = slotsForPicker({
    slots,
    staff,
    timeZone: business.timeZone,
    masters: business.masters,
    today,
    daysAhead: business.maxDaysAhead,
    language: i18n.language,
  })
  const current =
    days.find((d) => d.date === day) ??
    days.find((d) => d.slots.some((s) => !s.full)) ??
    days[0]

  const hintOf = (s: PickerSlot) =>
    [
      s.title,
      s.master,
      s.free !== null &&
        (s.full ? t('booking.full') : t('booking.seats', { count: s.free })),
    ]
      .filter(Boolean)
      .join(' · ') || undefined

  const pickerSlots = (list: PickerSlot[]) =>
    list.map((s) => ({
      id: s.id,
      label: s.time,
      hint: hintOf(s),
      disabled: s.full,
    }))

  const chosen =
    slot !== undefined && current.slots.some((s) => s.id === slot && !s.full)

  const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  // The offset of the shown day: it changes inside the window at a DST switch.
  const zoneName = zoneNameIn(
    business.timeZone,
    i18n.language,
    new Date(`${current?.date ?? today}T12:00:00Z`),
  )

  return (
    <>
      <Typography variant="h3" component="h2" tabIndex={-1} ref={heading}>
        {title ?? t('booking.chooseTime')}
      </Typography>
      {before}
      {taken && (
        <Typography variant="t3" color="red-300" role="status">
          {t('booking.taken')}
        </Typography>
      )}
      <SlotPicker
        daysLabel={t('booking.daysLabel')}
        slotsLabel={t('booking.timesLabel')}
        emptyText={t('booking.noTimesThisDay')}
        days={days.map((d) => ({
          id: d.date,
          weekday: d.weekday,
          number: d.number,
          today: d.date === today,
          empty: d.slots.length === 0,
        }))}
        day={current.date}
        onDayChange={(date) => onChange({ day: date, slot: undefined })}
        slots={pickerSlots(current.slots)}
        value={slot ?? null}
        onChange={(id) => onChange({ day: current.date, slot: id })}
      />
      {days.every((d) => d.slots.length === 0) && hasContacts(business) && (
        <>
          <Typography variant="t3" color="grey-500">
            {t('booking.callToBook')}
          </Typography>
          <ContactLinks contacts={business} />
        </>
      )}
      {zoneName && business.timeZone !== browserZone && (
        <Typography variant="t4" color="grey-500">
          {t('booking.zoneNote', { zone: zoneName })}
        </Typography>
      )}
      {failure && (
        <Typography variant="t4" color="red-300" role="alert">
          {failure}
        </Typography>
      )}
      {/* Always there, off until a time is chosen: a bar that appeared with the
        choice would lift the centred screen under the finger. */}
      <ActionBar row={secondary !== undefined} flush>
        <Button
          fullWidth
          size="large"
          colorScheme="blue"
          disabled={!chosen}
          loading={actionLoading}
          onClick={onContinue}
        >
          {actionLabel ?? t('booking.continue')}
        </Button>
        {secondary}
      </ActionBar>
    </>
  )
}
