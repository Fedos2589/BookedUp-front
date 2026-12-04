import { expect, test } from 'vitest'

import { type Invitation, type Member, type Staff, teamRows } from './teamRows'

const member = (name: string, role: Member['role']): Member => ({
  userId: `u-${name}`,
  name,
  email: `${name}@example.com`,
  role,
  staffId: null,
})
const staff = (name: string, extra: Partial<Staff> = {}): Staff => ({
  id: `s-${name}`,
  name,
  userId: null,
  archived: false,
  scheduleMode: 'HOURS',
  ...extra,
})
const invitation = (extra: Partial<Invitation> = {}): Invitation => ({
  id: 'i-1',
  role: 'MASTER',
  note: null,
  staffId: null,
  invitedBy: null,
  expiresAt: '2026-12-10T00:00:00.000Z',
  createdAt: '2026-12-03T00:00:00.000Z',
  ...extra,
})
const options = { unnamed: 'Unnamed', language: 'en' }

test('everyone is in one list: the owner first, then by name', () => {
  const rows = teamRows(
    [
      member('Vera', 'MASTER'),
      member('Zoya', 'OWNER'),
      member('Boris', 'ADMIN'),
    ],
    [invitation({ note: 'Gleb' })],
    [staff('Petr')],
    options,
  )

  expect(rows.map((row) => [row.name, row.state])).toEqual([
    ['Zoya', 'member'],
    ['Boris', 'member'],
    ['Gleb', 'invited'],
    ['Petr', 'noAccount'],
    ['Vera', 'member'],
  ])
})

test('schedules that are linked or archived are not people of their own', () => {
  const rows = teamRows(
    [],
    [],
    [staff('Vera', { userId: 'u-Vera' }), staff('Gone', { archived: true })],
    options,
  )

  expect(rows).toEqual([])
})

test('an invitation is named by its note, else its schedule, else «unnamed»', () => {
  const rows = teamRows(
    [],
    [
      invitation({ id: 'a', note: 'Maria' }),
      invitation({ id: 'b', staffId: 's-Petr' }),
      invitation({ id: 'c', role: 'ADMIN' }),
    ],
    [staff('Petr', { userId: 'u-Petr' })],
    options,
  )

  expect(rows.map((row) => row.name)).toEqual(['Maria', 'Petr', 'Unnamed'])
})

test('a schedule with a pending invitation is that invitation, not a second person', () => {
  const rows = teamRows(
    [],
    [invitation({ staffId: 's-Petr' })],
    [staff('Petr')],
    options,
  )

  expect(rows.map((row) => [row.name, row.state])).toEqual([
    ['Petr', 'invited'],
  ])
})
