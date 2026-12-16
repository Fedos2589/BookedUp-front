import { expect, test } from 'vitest'

import type {
  PublicBookingControllerBusiness200MastersItem as Master,
  PublicBookingControllerSlots200Item as Slot,
} from '@/api/generated.schemas'
import { ANY_MASTER } from './bookingSearch'
import { defaultStaff } from './defaultStaff'

const master = (id: string, scheduleMode: 'HOURS' | 'GROUPS'): Master => ({
  id,
  name: id,
  scheduleMode,
})
const slot = (staffId: string, over: Partial<Slot> = {}): Slot => ({
  staffId,
  startsAt: '2026-11-24T09:00:00.000Z',
  endsAt: '2026-11-24T10:00:00.000Z',
  title: null,
  description: null,
  capacity: 1,
  booked: 0,
  full: false,
  groupId: null,
  oneOffSessionId: null,
  ...over,
})

test('hours masters with time: any', () => {
  const masters = [master('a', 'HOURS'), master('b', 'HOURS')]
  expect(defaultStaff(masters, [slot('a'), slot('b')])).toBe(ANY_MASTER)
})

test('two group masters with a class: all classes', () => {
  const masters = [master('c', 'GROUPS'), master('d', 'GROUPS')]
  expect(defaultStaff(masters, [slot('d', { groupId: 'g' })])).toBe(ANY_MASTER)
})

test('one group master among hours masters: that master when only they have time', () => {
  const masters = [master('a', 'HOURS'), master('c', 'GROUPS')]
  expect(defaultStaff(masters, [slot('c', { groupId: 'g' })])).toBe('c')
})

test('nobody has time: the first master', () => {
  const masters = [master('a', 'HOURS'), master('b', 'HOURS')]
  expect(defaultStaff(masters, [])).toBe('a')
})

test('no masters: nothing', () => {
  expect(defaultStaff([], [])).toBeUndefined()
})
