import { useTranslation } from 'react-i18next'
import { DatePicker } from 'ted-ui/DatePicker'
import { Typography } from 'ted-ui/Typography'

import { dayLabel, weekdayLabel } from '@/dates'
import { BookingsInTheWay } from '@/pages/schedule/BookingsInTheWay'
import type { useCancelDate } from './useCancelDate'

// The form of «cancel a day»: the body of that step of the group's dates dialog.
// Its buttons are the dialog's footer, so the submit one points here by `formId`.
export function CancelDateFields({
  state,
  group,
  today,
}: {
  state: ReturnType<typeof useCancelDate>
  group: { weekdays: number[] }
  today: string
}) {
  const { t, i18n } = useTranslation()
  const { formId, formRef, date, problem, cancel, inTheWay, pick, submit } =
    state

  return (
    <form
      id={formId}
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <DatePicker
        label={t('schedule.groups.cancelDate')}
        value={date}
        minDate={today}
        error={!!problem}
        errorText={
          problem &&
          t(`schedule.groups.${problem}`, {
            days: group.weekdays
              .map((d) => weekdayLabel(d, i18n.language))
              .join(', '),
          })
        }
        onChange={pick}
      />
      {date && !problem && (
        <Typography variant="t4" component="p" color="grey-500">
          {dayLabel(date, i18n.language)}
        </Typography>
      )}
      {cancel.isError &&
        (inTheWay !== undefined ? (
          <BookingsInTheWay count={inTheWay} date={date} />
        ) : (
          <Typography variant="t4" color="red-300" role="alert">
            {t('schedule.groups.cancelFailed')}
          </Typography>
        ))}
    </form>
  )
}
