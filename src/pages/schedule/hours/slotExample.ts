const FIRST_START = 9 * 60

const clock = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`

// «9:00, 9:30, 10:00…» — what a booking step of this length means for the client.
export function slotExample(step: number) {
  const starts = [0, 1, 2].map((i) => clock(FIRST_START + i * step))
  return `${starts.join(', ')}…`
}
