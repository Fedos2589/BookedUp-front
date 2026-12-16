import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from 'ted-ui/ConfirmDialog'
import { TabsRounded } from 'ted-ui/TabsRounded'
import { Typography } from 'ted-ui/Typography'

import type {
  StaffControllerList200Item,
  StaffScheduleControllerSetModeBodyMode,
} from '@/api/generated.schemas'
import { useStaffScheduleControllerSetMode } from '@/api/schedule/schedule'
import { getStaffControllerListQueryKey } from '@/api/staff/staff'
import { useCurrentBusiness } from '@/business/currentBusiness'
import styles from './Schedule.module.scss'
import { useHasSchedule } from './useHasSchedule'

// One-to-one hours or groups: what the master's schedule is made of. The list
// answer is the truth, so the tab follows it and not the click.
export function ModeSwitch({ staff }: { staff: StaffControllerList200Item }) {
  const { t } = useTranslation()
  const { id: businessId } = useCurrentBusiness()
  const queryClient = useQueryClient()
  const setMode = useStaffScheduleControllerSetMode({
    mutation: {
      // The answer is the saved mode: shown at once, even when the reload
      // below fails (the list keeps its data then).
      onSuccess: ({ mode }, { staffId }) =>
        queryClient.setQueryData<StaffControllerList200Item[]>(
          getStaffControllerListQueryKey(businessId),
          (list) =>
            list?.map((s) =>
              s.id === staffId ? { ...s, scheduleMode: mode } : s,
            ),
        ),
      onSettled: () =>
        queryClient.invalidateQueries({
          queryKey: getStaffControllerListQueryKey(businessId),
        }),
    },
  })
  // The mode the master asked for while there is something in the current one.
  const [asking, setAsking] = useState<StaffScheduleControllerSetModeBodyMode>()
  const hasSchedule = useHasSchedule(staff)
  const change = (mode: StaffScheduleControllerSetModeBodyMode) =>
    setMode.mutate({ businessId, staffId: staff.id, data: { mode } })
  const modes: StaffScheduleControllerSetModeBodyMode[] = ['HOURS', 'GROUPS']

  return (
    <div className={styles.mode}>
      <TabsRounded
        aria-label={t('schedule.mode.label')}
        data={modes.map((mode) => ({
          value: mode,
          label: t(`schedule.mode.${mode}`),
          disabled: setMode.isPending,
        }))}
        value={staff.scheduleMode}
        onChange={(mode) => {
          if (mode === staff.scheduleMode) return
          if (hasSchedule) setAsking(mode)
          else change(mode)
        }}
      />
      {modes.map((mode) => (
        <Typography key={mode} variant="t4" component="p" color="grey-500">
          {t(`schedule.mode.hint.${mode}`)}
        </Typography>
      ))}
      {asking && (
        <ConfirmDialog
          isVisible
          title={t('schedule.mode.confirmTitle')}
          confirmLabel={t('schedule.mode.confirm')}
          onClose={() => setAsking(undefined)}
          onConfirm={() => {
            change(asking)
            setAsking(undefined)
          }}
        >
          {t('schedule.mode.confirmText')}
        </ConfirmDialog>
      )}
      {setMode.isError && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('schedule.mode.failed')}
        </Typography>
      )}
    </div>
  )
}
