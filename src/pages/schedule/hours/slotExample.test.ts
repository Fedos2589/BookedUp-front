import { expect, test } from 'vitest'

import { slotExample } from './slotExample'

test('three starts from 9:00, one step apart', () => {
  expect(slotExample(30)).toBe('9:00, 9:30, 10:00…')
  expect(slotExample(45)).toBe('9:00, 9:45, 10:30…')
  expect(slotExample(60)).toBe('9:00, 10:00, 11:00…')
  expect(slotExample(10)).toBe('9:00, 9:10, 9:20…')
})
