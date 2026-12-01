import type {
  PublicBookingControllerBusiness200MastersItem as Master,
  PublicBookingControllerSlots200Item as Slot,
} from '@/api/generated.schemas'
import { anyMasterOffered } from './anyMasterOffered'
import { ANY_MASTER } from './bookingSearch'
import { hasFreeTime } from './hasFreeTime'

// Who the step starts with when the address names nobody: «any» if offered,
// else the first master with a free time, else the first master. Not stored:
// until the client picks, it follows the times, so when the last time of «any»
// goes, the field moves to a master who still has one.
export function defaultStaff(
  masters: Master[],
  slots: Slot[],
): string | undefined {
  if (anyMasterOffered(masters, slots)) return ANY_MASTER
  const withTime = masters.find((m) => hasFreeTime(m.id, slots))
  return (withTime ?? masters[0])?.id
}
