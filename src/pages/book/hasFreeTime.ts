import type { PublicBookingControllerSlots200Item as Slot } from '@/api/generated.schemas'

// One rule for «this master has something to book»: the field greys a master
// out by it and the default master is chosen by it.
export const hasFreeTime = (staffId: string, slots: Slot[]): boolean =>
  slots.some((slot) => !slot.full && slot.staffId === staffId)
