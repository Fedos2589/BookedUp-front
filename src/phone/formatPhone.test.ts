import { expect, test } from 'vitest'

import { formatPhone } from './formatPhone'

test('a Russian number is grouped for reading', () => {
  expect(formatPhone('+79990000002')).toBe('+7 999 000 00 02')
})
