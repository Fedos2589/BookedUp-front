import { expect, test } from 'vitest'

import {
  calendarSearchOf,
  defaultMaster,
  shiftDate,
  weekDates,
} from './calendarSearch'

const staffId = '00000000-0000-4000-8000-000000000021'

test('an empty address says nothing', () => {
  expect(calendarSearchOf({})).toEqual({})
})

test('a valid address is kept', () => {
  expect(
    calendarSearchOf({ view: 'week', date: '2026-11-17', staffId }),
  ).toEqual({ view: 'week', date: '2026-11-17', staffId })
})

test('«new booking» in the address is kept only as true', () => {
  expect(calendarSearchOf({ newBooking: true })).toEqual({ newBooking: true })
  expect(calendarSearchOf({ newBooking: 'yes' })).toEqual({})
})

test('a client in the address is kept only as an id', () => {
  expect(calendarSearchOf({ clientId: staffId })).toEqual({ clientId: staffId })
  expect(calendarSearchOf({ clientId: 'vera' })).toEqual({})
})

test('a booking in the address is kept only as an id', () => {
  expect(calendarSearchOf({ booking: staffId })).toEqual({ booking: staffId })
  expect(calendarSearchOf({ booking: 'x' })).toEqual({})
})

test('junk falls back to the defaults', () => {
  expect(
    calendarSearchOf({ view: 'month', date: '2026-02-30', staffId: 42 }),
  ).toEqual({})
  expect(calendarSearchOf({ date: 'tomorrow' }).date).toBeUndefined()
})

test('prev and next step a day, or a week, across a month end', () => {
  expect(shiftDate('2026-11-30', 'day', 1)).toBe('2026-12-01')
  expect(shiftDate('2026-12-01', 'day', -1)).toBe('2026-11-30')
  expect(shiftDate('2026-11-30', 'week', 1)).toBe('2026-12-07')
  expect(shiftDate('2026-03-02', 'week', -1)).toBe('2026-02-23')
})

test('a week is the calendar week, Monday to Sunday, whichever day is asked', () => {
  const week = [
    '2026-11-16',
    '2026-11-17',
    '2026-11-18',
    '2026-11-19',
    '2026-11-20',
    '2026-11-21',
    '2026-11-22',
  ]
  expect(weekDates('2026-11-18')).toEqual(week) // a Wednesday
  expect(weekDates('2026-11-16')).toEqual(week) // the Monday
  expect(weekDates('2026-11-22')).toEqual(week) // the Sunday
  expect(weekDates('2026-12-02')[0]).toBe('2026-11-30') // across a month end
})

test('the default master is the signed-in user’s own, else the first', () => {
  const masters = [
    { id: 'a', userId: 'u1' },
    { id: 'b', userId: 'u2' },
    { id: 'c', userId: null },
  ]
  expect(defaultMaster(masters, 'u2')?.id).toBe('b')
  expect(defaultMaster(masters, 'nobody')?.id).toBe('a')
  expect(defaultMaster([], 'u1')).toBeUndefined()
})
