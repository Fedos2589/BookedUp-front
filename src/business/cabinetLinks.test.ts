import { expect, test } from 'vitest'

import { cabinetLinksFor } from './cabinetLinks'

const targets = (role: Parameters<typeof cabinetLinksFor>[0]) =>
  cabinetLinksFor(role).map((link) => link.to)

test('the owner sees every link, in the navigation order', () => {
  expect(targets('OWNER')).toEqual([
    '/today',
    '/calendar',
    '/clients',
    '/schedule',
    '/team',
    '/notifications',
    '/settings',
  ])
})

test('the owner sees the billing link only where there is something to pay', () => {
  expect(cabinetLinksFor('OWNER').map((link) => link.to)).not.toContain(
    '/billing',
  )
  expect(cabinetLinksFor('OWNER', true).map((link) => link.to)).toContain(
    '/billing',
  )
})

test('nobody but the owner sees the billing link', () => {
  expect(cabinetLinksFor('ADMIN', true).map((link) => link.to)).not.toContain(
    '/billing',
  )
  expect(cabinetLinksFor('MASTER', true).map((link) => link.to)).not.toContain(
    '/billing',
  )
})

test('an admin sees settings and the team', () => {
  expect(targets('ADMIN')).toEqual([
    '/today',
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
    '/today',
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
