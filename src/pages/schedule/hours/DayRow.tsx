import {
  Controller,
  useFieldArray,
  useFormContext,
  useWatch,
} from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Switch } from 'ted-ui/Switch'
import { Typography } from 'ted-ui/Typography'

import { fieldErrorText } from '@/forms/fieldError'
import styles from '@/pages/schedule/Schedule.module.scss'
import { IntervalRow } from './IntervalRow'
import { DEFAULT_INTERVAL, nextInterval, type Week } from './weekModel'

// One weekday of the week form: «I work» and, when on, its intervals.
export function DayRow({
  index,
  name,
  shortName = name,
}: {
  index: number
  name: string
  // Where the day's name must be short (a phone); the group is named in full.
  shortName?: string
}) {
  const { t } = useTranslation()
  const {
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<Week>()
  const intervals = useFieldArray({
    control,
    name: `days.${index}.intervals`,
  })
  const working = useWatch({ control, name: `days.${index}.working` })
  const emptyDay = errors.days?.[index]
  return (
    <div role="group" aria-label={name} className={styles.day}>
      <div className={styles.dayHead}>
        <Typography variant="h6" aria-hidden className={styles.dayName}>
          <span className={styles.longName}>{name}</span>
          <span className={styles.shortName}>{shortName}</span>
        </Typography>
        <Controller
          control={control}
          name={`days.${index}.working`}
          render={({ field }) => (
            <Switch
              size="small"
              // Before its (hidden) label, so nothing pushes it from the name.
              labelPlacement="end"
              // The switch says it; the words stay for the screen reader.
              label={
                <span className={styles.hidden}>
                  {t('schedule.hours.working')}
                </span>
              }
              checked={field.value}
              onCheckedChange={(on) => {
                field.onChange(on)
                if (on && intervals.fields.length === 0)
                  intervals.append(
                    { ...DEFAULT_INTERVAL },
                    { shouldFocus: false },
                  )
              }}
            />
          )}
        />
      </div>
      {working ? (
        <div className={styles.intervals}>
          {intervals.fields.map((field, at) => (
            <IntervalRow
              key={field.id}
              dayIndex={index}
              at={at}
              dayName={name}
              onAdd={
                at === intervals.fields.length - 1
                  ? () =>
                      intervals.append(
                        nextInterval(
                          getValues(`days.${index}.intervals`).at(-1),
                        ),
                        { shouldFocus: false },
                      )
                  : undefined
              }
              onRemove={() => {
                // A day without intervals is a day off.
                if (intervals.fields.length === 1)
                  setValue(`days.${index}.working`, false, {
                    shouldDirty: true,
                  })
                intervals.remove(at)
              }}
            />
          ))}
          {emptyDay?.message && (
            <Typography variant="t4" color="red-300" role="alert">
              {fieldErrorText(t, emptyDay)}
            </Typography>
          )}
        </div>
      ) : (
        <Typography variant="t3" color="grey-500" className={styles.dayOff}>
          {t('schedule.hours.dayOff')}
        </Typography>
      )}
    </div>
  )
}
