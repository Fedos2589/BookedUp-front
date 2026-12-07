import { expect, test } from 'vitest'

import { timeZoneOptions, zoneCity, zoneMatches } from './timeZones'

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

test('a zone is found by the name it is shown under or by its city', () => {
  const label = 'Moscow Standard Time (UTC+3)'
  expect(zoneCity('America/Argentina/Buenos_Aires')).toBe('Buenos Aires')
  expect(zoneMatches('Europe/Kirov', 'kirov', label)).toBe(true)
  expect(zoneMatches('Europe/Kirov', 'standard', label)).toBe(true)
  expect(zoneMatches('Europe/Kirov', 'paris', label)).toBe(false)
})
