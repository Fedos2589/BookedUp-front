import { expect, test } from 'vitest'

import { slotExample } from './slotExample'

test('three starts from 9:00, one step apart', () => {
  expect(slotExample(30)).toBe('09:00, 09:30, 10:00…')
  expect(slotExample(45)).toBe('09:00, 09:45, 10:30…')
  expect(slotExample(60)).toBe('09:00, 10:00, 11:00…')
  expect(slotExample(10)).toBe('09:00, 09:10, 09:20…')
})
