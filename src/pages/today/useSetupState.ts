import type {
  PublicBookingControllerSlots200Item as Slot,
  StaffControllerList200Item as Staff,
} from '@/api/generated.schemas'
import { useBookingData } from '@/pages/book/useBookingData'

export type SetupState =
  | { kind: 'unknown' }
  | { kind: 'ready' }
  | { kind: 'steps'; hasMaster: boolean; hasPhone: boolean }
  | { kind: 'ownHours' }

const free = (slots: Slot[], staffId?: string) =>
  slots.some((s) => !s.full && (staffId === undefined || s.staffId === staffId))

// Where the business stands before clients can book: the owner's list of what is
// left (no free time in the booking window), a master's own empty hours, or
// nothing to say. The free time is the one the public page offers.
export function useSetupState(
  business: { slug: string; phone: string | null },
  staff: Staff[] | undefined,
  userId: string,
  manages: boolean,
): SetupState {
  const { slots } = useBookingData(business.slug)
  if (!staff || slots.isLoading) return { kind: 'unknown' }
  // A failed read must not tell the owner the business is not ready.
  if (slots.isError) return { kind: 'ready' }
  const times = slots.data ?? []
  const active = staff.filter((s) => !s.archived)
  if (manages) {
    return free(times)
      ? { kind: 'ready' }
      : {
          kind: 'steps',
          hasMaster: active.length > 0,
          hasPhone: Boolean(business.phone),
        }
  }
  const own = active.find((s) => s.userId === userId)
  return own && !free(times, own.id) ? { kind: 'ownHours' } : { kind: 'ready' }
}
