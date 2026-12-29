import { expect, test } from 'vitest'

import { commonSaving, yearlySaving } from './yearlySaving'

const quote = (total: string, currency = 'USD') => ({ total, currency })

test('a year at 1 000 against 12 months at 100 saves 17 %', () => {
  expect(yearlySaving(quote('100'), quote('1000'))).toBe(17)
})

test('no saving is said without both prices', () => {
  expect(yearlySaving(undefined, quote('8300'))).toBeUndefined()
  expect(yearlySaving(quote('1000'), undefined)).toBeUndefined()
})

test('zeros, other currencies and a dearer year say nothing', () => {
  expect(yearlySaving(quote('0'), quote('8300'))).toBeUndefined()
  expect(yearlySaving(quote('1000'), quote('0'))).toBeUndefined()
  expect(yearlySaving(quote('1000'), quote('8300', 'EUR'))).toBeUndefined()
  expect(yearlySaving(quote('1000'), quote('12000'))).toBeUndefined()
  expect(yearlySaving(quote('1000'), quote('13000'))).toBeUndefined()
  expect(yearlySaving(quote('abc'), quote('8300'))).toBeUndefined()
})

test('one saving is common only when every plan saves it', () => {
  expect(commonSaving([17, 17, 17])).toBe(17)
  expect(commonSaving([17, 16, 17])).toBeUndefined()
  expect(commonSaving([undefined, undefined])).toBeUndefined()
})
