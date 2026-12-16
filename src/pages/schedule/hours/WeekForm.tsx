import { RiRestartLine } from '@remixicon/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { toast } from 'ted-ui/Toast/Toast'
import { Typography } from 'ted-ui/Typography'

import {
  getStaffScheduleControllerWeeklyQueryKey,
  useStaffScheduleControllerReplaceWeekly,
} from '@/api/schedule/schedule'
import { getPublicBookingControllerSlotsQueryKey } from '@/api/public-booking/public-booking'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import styles from '@/pages/schedule/Schedule.module.scss'
import { DayRow } from './DayRow'
import { focusFirstInvalid } from '@/forms/focusFirstInvalid'
import { SlotStep } from './SlotStep'
import { useRevalidateAll } from './useRevalidateAll'
import {
  fromWindows,
  toWindows,
  workingWeek,
  type Week,
  type WindowDto,
} from './weekModel'
import { weekSchema } from './weekSchema'

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const

export function WeekForm({
  staffId,
  windows,
}: {
  staffId: string
  windows: readonly WindowDto[]
}) {
  const { t } = useTranslation()
  const { id: businessId, slug } = useCurrentBusiness()
  const queryClient = useQueryClient()
  const form = useForm<Week>({
    resolver: zodResolver(weekSchema),
    defaultValues: fromWindows(windows),
  })
  const save = useStaffScheduleControllerReplaceWeekly()
  useRevalidateAll(form)
  const formRef = useRef<HTMLFormElement>(null)

  const days = useWatch({ control: form.control, name: 'days' })
  const allOff = days.every((day) => !day.working)
  const dirty = form.formState.isDirty
  useUnsavedInput(dirty)

  const submit = (week: Week) =>
    save.mutate(
      { businessId, staffId, data: { windows: toWindows(week) } },
      {
        onSuccess: (answer) => {
          queryClient.setQueryData(
            getStaffScheduleControllerWeeklyQueryKey(businessId, staffId),
            answer,
          )
          form.reset(fromWindows(answer.windows))
          toast(t('schedule.hours.saved'))
          // «Today» reads the booking page's times: they changed.
          void queryClient.invalidateQueries({
            queryKey: getPublicBookingControllerSlotsQueryKey(slug),
          })
        },
      },
    )
  const cancel = () => {
    form.reset()
    save.reset()
  }

  return (
    <FormProvider {...form}>
      <form
        ref={formRef}
        className={styles.hours}
        noValidate
        onSubmit={(e) =>
          void form.handleSubmit(submit, () =>
            focusFirstInvalid(formRef.current),
          )(e)
        }
      >
        <Typography variant="h5" component="h2">
          {t('schedule.hours.title')}
        </Typography>
        {/* Typed while the request runs would be wiped by its answer. */}
        <fieldset disabled={save.isPending} className={styles.group}>
          {allOff && (
            <Button
              type="button"
              variant="solid"
              colorScheme="outline"
              onClick={() => {
                form.setValue('days', workingWeek(form.getValues()).days, {
                  shouldDirty: true,
                })
                // This button goes away now; focus moves to the first time.
                requestAnimationFrame(() =>
                  formRef.current
                    ?.querySelector<HTMLElement>('input[type="time"]')
                    ?.focus(),
                )
              }}
            >
              {t('schedule.hours.fillWeek')}
            </Button>
          )}
          <SlotStep />
          {WEEKDAYS.map((day, index) => (
            <DayRow
              key={day}
              index={index}
              name={t(`schedule.weekday.${day}`)}
              shortName={t(`schedule.weekdayShort.${day}`)}
            />
          ))}
        </fieldset>
        {save.isError && (
          <Typography variant="t4" color="red-300" role="alert">
            {t('schedule.hours.saveFailed')}
          </Typography>
        )}
        <ActionBar row flush>
          <Button
            type="submit"
            fullWidth
            variant="solid"
            colorScheme="blue"
            disabled={!dirty}
            loading={save.isPending}
          >
            {t('common.save')}
          </Button>
          <Button
            type="button"
            fullWidth
            variant="ghost"
            colorScheme="grey"
            disabled={!dirty || save.isPending}
            onClick={cancel}
          >
            <RiRestartLine size={16} aria-hidden />
            {t('schedule.hours.reset')}
          </Button>
        </ActionBar>
      </form>
    </FormProvider>
  )
}
