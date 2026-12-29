import type { ReactNode } from 'react'
import type {
  ScheduleGridColumn,
  ScheduleGridItem,
  ScheduleGridItemColorScheme,
} from 'ted-ui/ScheduleGrid'

import type {
  AppointmentsControllerList200Item,
  SlotsControllerSlots200Item,
  StaffControllerList200Item,
} from '@/api/generated.schemas'
import { localMoment, timeIn } from '@/dates'
import { meetingItemId } from './meetingOf'

export type CalendarLabels = {
  day: (date: string) => string
  seats: (title: string | null, free: number, capacity: number) => string
  // A meeting that is over says so in its accessible text, not by pale alone.
  ended: (text: string) => string
  // A booking's text on its bar: the start (the axis is hard to read off) and the client.
  booking: (time: string, name: string) => ReactNode
  // A column's header; `off` when the master has no hours that day at all.
  column: (label: string, off: boolean) => ReactNode
}

const colorOf: Record<
  AppointmentsControllerList200Item['status'],
  ScheduleGridItemColorScheme
> = {
  BOOKED: 'blue',
  CONFIRMED: 'green',
  DONE: 'grey',
  NO_SHOW: 'red',
  CANCELLED: 'grey',
}

// Where something sits in the column of the day it starts in: its start, and
// its end, which stops at midnight when it runs past (1440 — the grid's 24:00).
function placeOf(startsAt: string, endsAt: string, timeZone: string) {
  const start = localMoment(startsAt, timeZone)
  const end = localMoment(endsAt, timeZone)
  if (!start || !end) return undefined
  return {
    date: start.date,
    startMinute: start.minute,
    endMinute: end.date === start.date ? end.minute : 1440,
  }
}

// Every booking and meeting once, filed under the master and the day it starts.
function itemsByColumn(
  appointments: AppointmentsControllerList200Item[],
  slots: SlotsControllerSlots200Item[],
  timeZone: string,
  now: Date,
  labels: CalendarLabels,
  archived: ReadonlySet<string>,
) {
  const byColumn = new Map<string, ScheduleGridItem[]>()
  // The columns with hours: a booking, a meeting or a free hour in them.
  const working = new Set<string>()
  const add = (
    staffId: string,
    startsAt: string,
    endsAt: string,
    item: (p: { startMinute: number; endMinute: number }) => ScheduleGridItem,
  ) => {
    const place = placeOf(startsAt, endsAt, timeZone)
    if (!place) return
    const key = `${staffId}|${place.date}`
    working.add(key)
    byColumn.set(key, [...(byColumn.get(key) ?? []), item(place)])
  }
  for (const a of appointments) {
    // A seat is shown inside its meeting, not as a booking of its own — but an
    // archived master's meetings are not offered any more.
    if ((a.groupId || a.oneOffSessionId) && !archived.has(a.staffId)) continue
    add(a.staffId, a.startsAt, a.endsAt, (place) => ({
      id: a.id,
      startMinute: place.startMinute,
      endMinute: place.endMinute,
      children: labels.booking(
        timeIn(new Date(a.startsAt), timeZone) ?? '',
        a.clientName,
      ),
      colorScheme: colorOf[a.status],
    }))
  }
  for (const s of slots) {
    // Free hours are empty space in the grid; only meetings are items.
    const meetingId = s.groupId ?? s.oneOffSessionId
    if (!meetingId) continue
    const seats = labels.seats(
      s.title,
      Math.max(s.capacity - s.booked, 0),
      s.capacity,
    )
    const over = new Date(s.endsAt).getTime() <= now.getTime()
    add(s.staffId, s.startsAt, s.endsAt, (place) => ({
      id: meetingItemId(s),
      startMinute: place.startMinute,
      endMinute: place.endMinute,
      children: over ? labels.ended(seats) : seats,
      colorScheme: s.full ? 'grey' : 'blue',
      faded: over,
    }))
  }
  // Free hours are not items, but they say the master works that day.
  for (const s of slots) {
    const place = placeOf(s.startsAt, s.endsAt, timeZone)
    if (place) working.add(`${s.staffId}|${place.date}`)
  }
  return { byColumn, working }
}

// What the grid shows: a day of several masters, or the days of one master.
export type CalendarRange =
  | { view: 'day'; date: string; staff: StaffControllerList200Item[] }
  | { view: 'week'; dates: string[]; master: StaffControllerList200Item }

// Bookings and meetings of a range as the kit grid's columns: the day view has
// a column per master, the week view a column per date. Times come from the
// business's clock, not the browser's.
export function toColumns({
  range,
  appointments,
  slots,
  timeZone,
  now,
  labels,
}: {
  range: CalendarRange
  appointments: AppointmentsControllerList200Item[]
  slots: SlotsControllerSlots200Item[]
  timeZone: string
  now: Date
  labels: CalendarLabels
}): ScheduleGridColumn[] {
  const { byColumn: items, working } = itemsByColumn(
    appointments,
    slots,
    timeZone,
    now,
    labels,
    new Set(
      (range.view === 'day' ? range.staff : [range.master])
        .filter((s) => s.archived)
        .map((s) => s.id),
    ),
  )
  const column = (
    id: string,
    label: string,
    staffId: string,
    date: string,
  ) => ({
    id,
    label: labels.column(label, !working.has(`${staffId}|${date}`)),
    items: items.get(`${staffId}|${date}`) ?? [],
  })
  return range.view === 'day'
    ? range.staff.map((s) => column(s.id, s.name, s.id, range.date))
    : range.dates.map((d) => column(d, labels.day(d), range.master.id, d))
}
