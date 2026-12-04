import { expect, test } from 'vitest'

import { cabinetLinksFor } from './cabinetLinks'

const targets = (role: Parameters<typeof cabinetLinksFor>[0]) =>
  cabinetLinksFor(role).map((link) => link.to)

test('the owner sees every link, in the navigation order', () => {
  expect(targets('OWNER')).toEqual([
    '/',
    '/calendar',
    '/clients',
    '/schedule',
    '/team',
    '/notifications',
    '/settings',
  ])
})

test('an admin sees settings and the team', () => {
  expect(targets('ADMIN')).toEqual([
    '/',
    '/calendar',
    '/clients',
    '/schedule',
    '/team',
    '/notifications',
    '/settings',
  ])
})

test('a master sees their notifications, but neither settings nor the team', () => {
  expect(targets('MASTER')).toEqual([
    '/',
    '/calendar',
    '/clients',
    '/schedule',
    '/notifications',
  ])
})

test('the daily links come before the setup ones, and each link has an icon', () => {
  const links = cabinetLinksFor('OWNER')

  expect(links.map((link) => link.group)).toEqual([
    'daily',
    'daily',
    'daily',
    'setup',
    'setup',
    'setup',
    'setup',
  ])
  expect(links.every((link) => link.icon)).toBe(true)
})
