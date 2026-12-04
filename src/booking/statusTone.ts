import type { TagColorScheme } from 'ted-ui/Tag'

// The colour of a booking's status tag, on the `/book` manage page and in the
// client's history in the cabinet.
export const STATUS_TONE = {
  BOOKED: 'blue',
  CONFIRMED: 'blue',
  DONE: 'emerald',
  NO_SHOW: 'orange',
  CANCELLED: 'red',
} as const satisfies Record<
  'BOOKED' | 'CONFIRMED' | 'DONE' | 'NO_SHOW' | 'CANCELLED',
  TagColorScheme
>
