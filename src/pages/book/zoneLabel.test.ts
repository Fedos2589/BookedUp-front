import { expect, test } from 'vitest'

import { zoneLabel } from './zoneLabel'

const at = new Date('2026-01-15T12:00:00Z')

test('the zone is named in words, with its offset from UTC', () => {
  expect(zoneLabel('Europe/Moscow', 'ru', at)).toEqual({
    zone: 'Москва, стандартное время',
    offset: 'UTC+3',
  })
  expect(zoneLabel('Europe/Berlin', 'en', at)).toEqual({
    zone: 'Central European Time',
    offset: 'UTC+1',
  })
})

test('UTC itself has no offset to show', () => {
  expect(zoneLabel('UTC', 'en', at).offset).toBe('UTC')
})
