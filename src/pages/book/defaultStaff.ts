import type {
  PublicBookingControllerBusiness200MastersItem as Master,
  PublicBookingControllerSlots200Item as Slot,
} from '@/api/generated.schemas'
import { anyMasterOffered } from './anyMasterOffered'
import { ANY_MASTER } from './bookingSearch'

// Who the step starts with when the address names nobody: «any» if offered,
// else the first master with a free time, else the first master.
export function defaultStaff(
  masters: Master[],
  slots: Slot[],
): string | undefined {
  if (anyMasterOffered(masters, slots)) return ANY_MASTER
  const withTime = masters.find((m) =>
    slots.some((s) => !s.full && s.staffId === m.id),
  )
  return (withTime ?? masters[0])?.id
}
