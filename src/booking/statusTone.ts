import type { TagColorScheme } from 'ted-ui/Tag'

// The colour of a booking's status tag: on the `/book` manage page, in the
// client's history and in the calendar's booking dialog.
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
