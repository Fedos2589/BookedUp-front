import { expect, test } from 'vitest'

import { countryOfZone } from './zoneCountry'

test('a zone gives the country its people most likely call from', () => {
  expect(countryOfZone('Europe/Moscow')).toBe('RU')
  expect(countryOfZone('Asia/Bangkok')).toBe('TH')
  expect(countryOfZone('America/Chicago')).toBe('US')
})

test('a zone the map does not know gives nothing', () => {
  expect(countryOfZone('Antarctica/Troll')).toBeUndefined()
})
