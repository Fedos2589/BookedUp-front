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

// A time that exists means hours are on, even when every place of it is taken.
const has = (slots: Slot[], staffId?: string) =>
  slots.some((s) => staffId === undefined || s.staffId === staffId)

// Where the business stands before clients can book: the owner's list of what is
// left (no time in the booking window), a master's own empty hours, or nothing
// to say. The times are the ones the public page offers; when they can't tell
// (nobody books online, or a read failed) the answer is «ready», not «not set up».
export function useSetupState(
  business: { slug: string; phone: string | null },
  staff: { data?: Staff[]; isError: boolean },
  userId: string,
  manages: boolean,
): SetupState {
  const { business: pub, slots } = useBookingData(business.slug)
  if (pub.isError || slots.isError || staff.isError) return { kind: 'ready' }
  if (!staff.data || pub.isPending || slots.isLoading)
    return { kind: 'unknown' }
  // Nobody books online (no Telegram, or no subscription: the banner says so):
  // there are no times to be missing.
  if (!pub.data.clientSignIn || !pub.data.bookingOpen) return { kind: 'ready' }
  const times = slots.data ?? []
  const active = staff.data.filter((s) => !s.archived)
  if (manages) {
    return has(times)
      ? { kind: 'ready' }
      : {
          kind: 'steps',
          hasMaster: active.length > 0,
          hasPhone: Boolean(business.phone),
        }
  }
  const own = active.find((s) => s.userId === userId)
  return own && !has(times, own.id) ? { kind: 'ownHours' } : { kind: 'ready' }
}
