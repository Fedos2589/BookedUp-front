import { clockOfMinute } from '@/dates'

const FIRST_START = 9 * 60

// «09:00, 09:30, 10:00…» — what a booking step of this length means for the client.
export function slotExample(step: number) {
  const starts = [0, 1, 2].map((i) => clockOfMinute(FIRST_START + i * step))
  return `${starts.join(', ')}…`
}
