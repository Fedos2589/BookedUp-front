import { addDays, isoWeekday } from '@/dates'

export type CalendarView = 'day' | 'week'

// What the address says; what it leaves out the page fills in (the day view,
// today on the business's clock, the account's own master). All optional, so a
// plain link to /calendar needs no search.
export type CalendarSearch = {
  view?: CalendarView
  date?: string
  staffId?: string
  // The cabinet home's «New booking»: the calendar opens with its dialog.
  newBooking?: true
  // With it: the client the dialog starts with (the client's card «Book»).
  clientId?: string
  // With it: the booking whose dialog opens (a link from the client's history).
  booking?: string
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

// A real calendar day written YYYY-MM-DD (2026-02-30 is not one).
const dayOf = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return
  const moment = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(moment.getTime()) &&
    moment.toISOString().startsWith(value)
    ? value
    : undefined
}

export const calendarSearchOf = (
  search: Record<string, unknown>,
): CalendarSearch => ({
  view: search.view === 'week' ? 'week' : undefined,
  date: dayOf(search.date),
  staffId:
    typeof search.staffId === 'string' && UUID.test(search.staffId)
      ? search.staffId
      : undefined,
  newBooking: search.newBooking === true ? true : undefined,
  booking:
    typeof search.booking === 'string' && UUID.test(search.booking)
      ? search.booking
      : undefined,
  clientId:
    typeof search.clientId === 'string' && UUID.test(search.clientId)
      ? search.clientId
      : undefined,
})

// One step of prev / next: a day in the day view, a week in the week view.
export const shiftDate = (
  date: string,
  view: CalendarView,
  direction: 1 | -1,
): string => addDays(date, direction * (view === 'week' ? 7 : 1))

// The calendar week a day is in, Monday first.
export const weekDates = (date: string): string[] => {
  const monday = addDays(date, 1 - isoWeekday(date))
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

// The master shown when the address names none (or one no longer in the team):
// the signed-in user's own, else the first.
export const defaultMaster = <M extends { userId?: string | null }>(
  masters: M[],
  userId: string,
): M | undefined => masters.find((m) => m.userId === userId) ?? masters[0]
