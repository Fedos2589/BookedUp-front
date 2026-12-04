import type { TagColorScheme } from 'ted-ui/Tag'

// The colour of a booking's status tag, on the `/book` manage page and in the
// client's history in the cabinet.
export const STATUS_TONE = {
  BOOKED: 'emerald',
  CONFIRMED: 'emerald',
  DONE: 'grey',
  NO_SHOW: 'orange',
  CANCELLED: 'grey',
} as const satisfies Record<
  'BOOKED' | 'CONFIRMED' | 'DONE' | 'NO_SHOW' | 'CANCELLED',
  TagColorScheme
>
