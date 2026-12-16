import type { StaffControllerList200Item } from '@/api/generated.schemas'
import {
  useGroupsControllerList,
  useStaffScheduleControllerWeekly,
} from '@/api/schedule/schedule'
import { useCurrentBusiness } from '@/business/currentBusiness'

// Whether the master has already made something in the current mode (hours or
// groups). The page loads the same queries, so this reads its cache.
export function useHasSchedule(staff: StaffControllerList200Item) {
  const { id: businessId } = useCurrentBusiness()
  const inHours = staff.scheduleMode === 'HOURS'
  const weekly = useStaffScheduleControllerWeekly(businessId, staff.id, {
    query: { enabled: inHours },
  })
  const groups = useGroupsControllerList(businessId, staff.id, {
    query: { enabled: !inHours },
  })
  return inHours
    ? (weekly.data?.windows.length ?? 0) > 0
    : (groups.data?.length ?? 0) > 0
}
