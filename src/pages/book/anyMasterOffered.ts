import type {
  PublicBookingControllerBusiness200MastersItem as Master,
  PublicBookingControllerSlots200Item as Slot,
} from '@/api/generated.schemas'

// A business whose offered masters are all group masters (two or more) is a
// business of classes: its "any" is "all classes", every class with its master.
export const onlyClasses = (masters: Master[]) =>
  masters.length > 1 && masters.every((m) => m.scheduleMode === 'GROUPS')

// "Any free master" is offered when an hours master has a free hours time: a
// group meeting has its own master. In a business of classes it is offered
// when any class has a seat. One rule for step 1's list and for an address
// that asks for "any".
export function anyMasterOffered(masters: Master[], slots: Slot[]): boolean {
  if (onlyClasses(masters)) return slots.some((slot) => !slot.full)
  const hoursMasters = new Set(
    masters
      .filter((master) => master.scheduleMode === 'HOURS')
      .map((master) => master.id),
  )
  return slots.some(
    (slot) =>
      !slot.full &&
      hoursMasters.has(slot.staffId) &&
      slot.groupId === null &&
      slot.oneOffSessionId === null,
  )
}
