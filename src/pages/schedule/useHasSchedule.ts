import type { StaffControllerList200Item } from '@/api/generated.schemas'
import {
  useGroupsControllerList,
  useGroupsControllerSessions,
  useStaffScheduleControllerDayOverrides,
  useStaffScheduleControllerWeekly,
} from '@/api/schedule/schedule'
import { useCurrentBusiness } from '@/business/currentBusiness'

// Whether the master has made something in the current mode: hours and special
// days, or groups and one-off sessions. The page loads the same queries, so
// this reads its cache. What did not load is not known to be empty: the answer
// is then «yes», and changing the type asks.
export function useHasSchedule(staff: StaffControllerList200Item) {
  const { id: businessId } = useCurrentBusiness()
  const inHours = staff.scheduleMode === 'HOURS'
  const weekly = useStaffScheduleControllerWeekly(businessId, staff.id, {
    query: { enabled: inHours },
  })
  const overrides = useStaffScheduleControllerDayOverrides(
    businessId,
    staff.id,
    { query: { enabled: inHours } },
  )
  const groups = useGroupsControllerList(businessId, staff.id, {
    query: { enabled: !inHours },
  })
  const sessions = useGroupsControllerSessions(businessId, staff.id, {
    query: { enabled: !inHours },
  })

  if (inHours) {
    if (!weekly.isSuccess || !overrides.isSuccess) return true
    return weekly.data.windows.length > 0 || overrides.data.length > 0
  }
  if (!groups.isSuccess || !sessions.isSuccess) return true
  return groups.data.length > 0 || sessions.data.length > 0
}
