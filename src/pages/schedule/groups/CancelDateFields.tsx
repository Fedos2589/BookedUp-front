import { useTranslation } from 'react-i18next'
import { DatePicker } from 'ted-ui/DatePicker'
import { Typography } from 'ted-ui/Typography'

import { BookingsInTheWay } from '@/pages/schedule/BookingsInTheWay'
import type { useCancelDate } from './useCancelDate'

// The form of «cancel a day»: the body of that step of the group's dates dialog.
// Its buttons are the dialog's footer, so the submit one points here by `formId`.
export function CancelDateFields({
  state,
  today,
}: {
  state: ReturnType<typeof useCancelDate>
  today: string
}) {
  const { t } = useTranslation()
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
        errorText={problem && t(`schedule.groups.${problem}`)}
        onChange={pick}
      />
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
