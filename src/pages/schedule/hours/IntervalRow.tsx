import { RiAddLine, RiDeleteBinLine } from '@remixicon/react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import useBreakpoints from 'ted-ui/hooks/useBreakpoints'
import { IconButton } from 'ted-ui/IconButton/IconButton'
import { TimePicker } from 'ted-ui/TimePicker'

import { endFromInput, endToInput } from '@/dates'
import { fieldErrorText } from '@/forms/fieldError'
import styles from '@/pages/schedule/Schedule.module.scss'
import { moveStart, type Week } from './weekModel'

// One interval of a day, in the week form (react-hook-form context).
export function IntervalRow({
  dayIndex,
  at,
  dayName,
  onAdd,
  onRemove,
}: {
  dayIndex: number
  at: number
  dayName: string
  // Only on the day's last interval.
  onAdd?: () => void
  onRemove: () => void
}) {
  const { t } = useTranslation()
  // 32px fields on a phone: two of them and the buttons are a row there.
  const size = useBreakpoints().isMobile ? 'small' : undefined
  const {
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<Week>()
  const step = useWatch({ control, name: 'slotMinutes' })
  const error = errors.days?.[dayIndex]?.intervals?.[at]
  const base = `days.${dayIndex}.intervals.${at}` as const
  return (
    <div className={styles.interval}>
      <Controller
        control={control}
        name={`${base}.start`}
        render={({ field }) => (
          <TimePicker
            className={styles.time}
            size={size}
            aria-label={t('schedule.hours.from', { day: dayName })}
            value={field.value}
            step={step}
            error={!!error}
            onChange={(start) => {
              if (start === null) return
              const moved = moveStart(getValues(base), start)
              field.onChange(moved.start)
              setValue(`${base}.end`, moved.end, { shouldDirty: true })
            }}
          />
        )}
      />
      <span aria-hidden className={styles.dash}>
        –
      </span>
      <Controller
        control={control}
        name={`${base}.end`}
        render={({ field }) => (
          <TimePicker
            className={styles.time}
            size={size}
            aria-label={t('schedule.hours.to', { day: dayName })}
            value={endToInput(field.value)}
            step={step}
            error={!!error}
            errorText={fieldErrorText(t, error)}
            onChange={(typed) =>
              typed !== null &&
              field.onChange(endFromInput(getValues(`${base}.start`), typed))
            }
          />
        )}
      />
      <IconButton
        size="small"
        className={styles.intervalButton}
        colorScheme="transparent"
        aria-label={t('schedule.hours.removeInterval', { day: dayName })}
        title={t('schedule.hours.removeIntervalHint')}
        onClick={onRemove}
      >
        <RiDeleteBinLine />
      </IconButton>
      {/* The other intervals keep the place, so the times line up. */}
      <IconButton
        size="small"
        className={`${styles.intervalButton} ${onAdd ? '' : styles.placeholder}`}
        colorScheme="transparent"
        aria-label={t('schedule.hours.addInterval', { day: dayName })}
        title={t('schedule.hours.addIntervalHint')}
        aria-hidden={onAdd ? undefined : true}
        inert={!onAdd}
        onClick={onAdd}
      >
        <RiAddLine />
      </IconButton>
    </div>
  )
}
