import { expect, test } from 'vitest'

import { countryOfZone } from './zoneCountry'

test('a zone gives the country its people most likely call from', () => {
  expect(countryOfZone('Europe/Moscow')).toBe('RU')
  expect(countryOfZone('Asia/Bangkok')).toBe('TH')
  expect(countryOfZone('America/Chicago')).toBe('US')
})

test('the old names Chrome reports for the same zones work too', () => {
  expect(countryOfZone('Europe/Kiev')).toBe('UA')
  expect(countryOfZone('Asia/Calcutta')).toBe('IN')
  expect(countryOfZone('Asia/Saigon')).toBe('VN')
})

test('every zone of a country with several gives that country', () => {
  expect(countryOfZone('Asia/Omsk')).toBe('RU')
  expect(countryOfZone('Pacific/Honolulu')).toBe('US')
})

test('a zone the map does not know gives nothing', () => {
  expect(countryOfZone('Antarctica/Troll')).toBeUndefined()
})
