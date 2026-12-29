import type { StaffControllerList200Item } from '@/api/generated.schemas'
import { roleCan, type Role } from '@/business/roles'

// The masters whose calendar the user may see: all for those who view every
// calendar, otherwise their own. An archived one only while `booked` names
// them (bookings in the days on screen: those clients are still coming), and
// after the active ones, so that none of them is the default.
export const mastersOf = (
  staff: StaffControllerList200Item[],
  role: Role,
  userId: string,
  booked: ReadonlySet<string> = new Set(),
) =>
  staff
    .filter(
      (s) =>
        (!s.archived || booked.has(s.id)) &&
        (roleCan(role, 'viewAllCalendars') || s.userId === userId),
    )
    .sort((a, b) => Number(a.archived) - Number(b.archived))
