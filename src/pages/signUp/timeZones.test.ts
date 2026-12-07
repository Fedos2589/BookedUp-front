import { expect, test } from 'vitest'

import { timeZoneOptions, zoneCity, zoneMatches, zoneText } from './timeZones'

test('lists the zones sorted, without duplicates', () => {
  expect(
    timeZoneOptions(['Europe/Moscow', 'Asia/Bangkok'], 'Asia/Bangkok'),
  ).toEqual(['Asia/Bangkok', 'Europe/Moscow'])
})

test("adds the browser's zone when the list lacks it (UTC is not in Intl's list)", () => {
  expect(timeZoneOptions(['Europe/Moscow'], 'UTC')).toEqual([
    'Europe/Moscow',
    'UTC',
  ])
})

test('a zone is shown with its city when that tells it apart', () => {
  expect(zoneCity('America/Argentina/Buenos_Aires')).toBe('Buenos Aires')
  expect(zoneText('Europe/Kirov', 'Moscow Standard Time (UTC+3)')).toBe(
    'Moscow Standard Time (UTC+3) · Kirov',
  )
  expect(zoneText('UTC', 'UTC')).toBe('UTC')
})

test('a zone is found by what it is shown as, or by its id', () => {
  const text = 'Moscow Standard Time (UTC+3) · Kirov'
  expect(zoneMatches('Europe/Kirov', 'kirov', text)).toBe(true)
  expect(zoneMatches('Europe/Kirov', 'standard', text)).toBe(true)
  expect(zoneMatches('Europe/Kirov', 'Europe/Ki', text)).toBe(true)
  expect(zoneMatches('Europe/Kirov', 'paris', text)).toBe(false)
})
