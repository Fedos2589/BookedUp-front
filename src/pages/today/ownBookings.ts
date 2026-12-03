import type {
  AppointmentsControllerList200Item as Appointment,
  StaffControllerList200Item as Staff,
} from '@/api/generated.schemas'

// What the person may see: everything for those who see all calendars, else
// only the bookings of their own master (none if they have none).
export const ownBookings = (
  appointments: Appointment[],
  seesAll: boolean,
  staff: Staff[],
  userId: string,
): Appointment[] => {
  if (seesAll) return appointments
  const own = staff.find((s) => s.userId === userId)?.id
  return appointments.filter((a) => a.staffId === own)
}
