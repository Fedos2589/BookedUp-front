import { expect, test } from 'vitest'

import {
  instantOf,
  clockOfMinute,
  dateIn,
  dayLabel,
  dateTimeIn,
  endFromInput,
  endToInput,
  timeIn,
  weekdayDateIn,
  weekdayLabel,
  zoneNameIn,
} from './dates'

test('the wall-clock time in a time zone, not the browser’s', () => {
  const now = new Date('2026-11-11T03:40:00Z')

  expect(timeIn(now, 'Asia/Bangkok')).toBe('10:40')
  expect(timeIn(now, 'Europe/Moscow')).toBe('06:40')
  expect(timeIn(now, 'America/New_York')).toBe('22:40')
})

test('follows daylight saving time', () => {
  expect(timeIn(new Date('2026-07-01T12:00:00Z'), 'Europe/Berlin')).toBe(
    '14:00',
  )
  expect(timeIn(new Date('2026-01-01T12:00:00Z'), 'Europe/Berlin')).toBe(
    '13:00',
  )
})

// The back canonicalises zones with Node's ICU; an older browser's ICU may not
// know a newer name, and Intl throws RangeError (review of #4).
test('a zone the browser does not know gives no time instead of throwing', () => {
  expect(timeIn(new Date('2026-11-11T03:40:00Z'), 'Mars/Olympus_Mons')).toBe(
    undefined,
  )
})

test('a date and time in the business zone, in the app’s language', () => {
  const moment = new Date('2026-11-18T20:30:00Z')

  // Already the 19th in Bangkok.
  expect(dateTimeIn(moment, 'Asia/Bangkok', 'en')).toBe('Nov 19, 03:30')
  expect(dateTimeIn(moment, 'Asia/Bangkok', 'ru')).toBe('19 нояб., 03:30')
  expect(dateTimeIn(moment, 'Mars/Olympus_Mons', 'en')).toBe(undefined)
})

test('dateIn is the calendar day on the business clock, not the browser', () => {
  const moment = new Date('2026-11-12T20:30:00Z')
  expect(dateIn(moment, 'Asia/Bangkok')).toBe('2026-11-13')
  expect(dateIn(moment, 'America/New_York')).toBe('2026-11-12')
})

test('dateIn is undefined for a zone this browser does not know', () => {
  expect(dateIn(new Date(), 'Mars/Olympus')).toBeUndefined()
})

test('a calendar day is worded in the app language without shifting by zone', () => {
  expect(dayLabel('2026-11-13', 'en')).toBe('Fri, Nov 13')
})

test('clockOfMinute: minutes after midnight as HH:MM, the next midnight as 00:00', () => {
  expect(clockOfMinute(0)).toBe('00:00')
  expect(clockOfMinute(15 * 60 + 5)).toBe('15:05')
  expect(clockOfMinute(1440)).toBe('00:00')
  expect(clockOfMinute(1440 + 60)).toBe('01:00')
})

test('weekdayLabel: ISO weekday 1 is Monday, 7 is Sunday', () => {
  expect(weekdayLabel(1, 'en')).toBe('Mon')
  expect(weekdayLabel(7, 'en')).toBe('Sun')
  expect(weekdayLabel(2, 'ru')).toBe('вт')
})

test('an end at or before the start is the next day, as the native field has no 24:00', () => {
  expect(endFromInput(540, 1080)).toBe(1080)
  expect(endFromInput(540, 0)).toBe(1440)
  expect(endFromInput(1320, 120)).toBe(1560)
  // Equal is the user's slip, not a 24-hour window: the model reports it.
  expect(endFromInput(540, 540)).toBe(540)
})

test('the field shows the end of a window running into the next day on the clock', () => {
  expect(endToInput(1440)).toBe(0)
  expect(endToInput(1560)).toBe(120)
  expect(endToInput(1080)).toBe(1080)
})

test('instantOf: a wall-clock minute of a day in the business zone, as an instant', () => {
  expect(instantOf('2026-11-17', 15 * 60, 'Asia/Bangkok')).toBe(
    '2026-11-17T08:00:00.000Z',
  )
})

test('instantOf: past 24h is the next day; DST is the zone’s own', () => {
  expect(instantOf('2026-11-17', 1440 + 30, 'Asia/Bangkok')).toBe(
    '2026-11-17T17:30:00.000Z',
  )
  // Berlin: +01:00 before the last Sunday of March, +02:00 after.
  expect(instantOf('2026-03-28', 10 * 60, 'Europe/Berlin')).toBe(
    '2026-03-28T09:00:00.000Z',
  )
  expect(instantOf('2026-03-29', 10 * 60, 'Europe/Berlin')).toBe(
    '2026-03-29T08:00:00.000Z',
  )
})

test('instantOf: undefined for a zone this browser does not know', () => {
  expect(instantOf('2026-11-17', 600, 'Mars/Olympus')).toBeUndefined()
})

const winter = new Date('2026-01-15T12:00:00Z')

test('a zone is named in words with its offset, never as the IANA name', () => {
  const ru = zoneNameIn('Europe/Moscow', 'ru', winter)
  expect(ru).toMatch(/\(UTC\+3\)$/)
  expect(ru).not.toContain('/')
  expect(zoneNameIn('Europe/Berlin', 'en', winter)).toMatch(/\(UTC\+1\)$/)
})

test('the offset follows daylight saving time of the given day', () => {
  const summer = new Date('2026-07-15T12:00:00Z')
  expect(zoneNameIn('Europe/Berlin', 'en', summer)).toMatch(/\(UTC\+2\)$/)
})

test('a zone without a name is its offset alone, not said twice', () => {
  expect(zoneNameIn('UTC', 'en', winter)).toBe('UTC')
  expect(zoneNameIn('Etc/GMT-3', 'en', winter)).toBe('UTC+3')
})

test('a zone this browser does not know gives no name instead of throwing', () => {
  expect(zoneNameIn('Mars/Olympus', 'en', winter)).toBeUndefined()
})

test('a weekday and a date in the business’s zone, worded in the app’s language', () => {
  const moment = new Date('2026-12-03T11:00:00Z')

  expect(weekdayDateIn(moment, 'Europe/Moscow', 'ru', 'short')).toBe(
    'чт, 3 декабря',
  )
  expect(weekdayDateIn(moment, 'Europe/Moscow', 'ru', 'long')).toBe(
    'четверг, 3 декабря',
  )
  expect(weekdayDateIn(moment, 'Europe/Moscow', 'en', 'short')).toBe(
    'Thu, December 3',
  )
  expect(weekdayDateIn(moment, 'Mars/Olympus_Mons', 'en', 'short')).toBe(
    undefined,
  )
})
