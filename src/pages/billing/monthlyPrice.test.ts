import { expect, test } from 'vitest'

import { monthlyPrice } from './monthlyPrice'

test('a year of 12 000 cents is $10.00 a month', () => {
  expect(monthlyPrice({ total: '12000', currency: 'USD' }, 'en')).toBe('$10.00')
})

test('a currency without minor units is not divided by 100', () => {
  expect(monthlyPrice({ total: '12000', currency: 'JPY' }, 'en')).toBe('¥1,000')
})

test('no price, nothing to say', () => {
  expect(monthlyPrice(undefined, 'en')).toBeUndefined()
  expect(monthlyPrice({ total: '0', currency: 'USD' }, 'en')).toBeUndefined()
  expect(monthlyPrice({ total: 'abc', currency: 'USD' }, 'en')).toBeUndefined()
  expect(monthlyPrice({ total: '100', currency: 'nope' }, 'en')).toBeUndefined()
})
