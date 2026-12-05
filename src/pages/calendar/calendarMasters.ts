import type { StaffControllerList200Item } from '@/api/generated.schemas'
import { roleCan, type Role } from '@/business/roles'

// The masters whose calendar the user may see: all the active ones for those
// who view every calendar, otherwise their own.
export const mastersOf = (
  staff: StaffControllerList200Item[],
  role: Role,
  userId: string,
) =>
  staff.filter(
    (s) =>
      !s.archived && (roleCan(role, 'viewAllCalendars') || s.userId === userId),
  )
