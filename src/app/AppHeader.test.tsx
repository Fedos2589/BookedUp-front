// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(cleanup)

// happy-dom's window knows its size; the DOM typings do not know happy-dom.
// The tests' default screen: wide enough for the cabinet's navigation (setup.ts).
const DESKTOP = { width: 1440, height: 900 }
const setViewport = (size: { width: number; height: number }) =>
  (
    window as unknown as {
      happyDOM: { setViewport: (size: object) => void }
    }
  ).happyDOM.setViewport(size)

test('on a wide screen the one header holds the navigation, the language and sign out', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  renderApp('/today')
  const header = await screen.findByRole('banner')

  expect(within(header).getByRole('navigation')).toBeTruthy()
  expect(within(header).getByRole('link', { name: 'Calendar' })).toBeTruthy()
  expect(within(header).getByRole('button', { name: 'Sign out' })).toBeTruthy()
  expect(screen.getAllByRole('button', { name: 'Sign out' })).toHaveLength(1)
})

test('the header marks the current page: Today on «/today», not on every page', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  const { router } = renderApp('/today')
  const header = await screen.findByRole('banner')
  const current = () =>
    within(within(header).getByRole('navigation'))
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page')
      .map((link) => link.textContent)

  expect(current()).toEqual(['Today'])

  await act(() => router.navigate({ to: '/calendar' }))

  await waitFor(() => expect(current()).toEqual(['Calendar']))
})

test('on a tablet the cabinet header is a burger too: the navigation does not fit', async () => {
  setViewport({ width: 1024, height: 768 })
  try {
    fakeApi({ 'GET /api/me': [200, account] })
    renderApp('/today')
    const header = await screen.findByRole('banner')

    expect(
      await within(header).findByRole('button', { name: 'Menu' }),
    ).toBeTruthy()
    expect(within(header).queryByRole('navigation')).toBeNull()
  } finally {
    setViewport(DESKTOP)
  }
})

test('the sign-in screen keeps the logo and the language only', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/sign-in')
  const header = await screen.findByRole('banner')

  expect(within(header).queryByRole('navigation')).toBeNull()
  expect(within(header).queryByRole('button', { name: 'Sign out' })).toBeNull()
})

test('on a phone the cabinet header is the logo and a burger that opens the menu', async () => {
  setViewport({ width: 390, height: 844 })
  try {
    fakeApi({ 'GET /api/me': [200, account] })
    renderApp('/today')
    const header = await screen.findByRole('banner')

    expect(within(header).queryByRole('navigation')).toBeNull()
    expect(
      within(header).queryByRole('button', { name: 'Sign out' }),
    ).toBeNull()

    const burger = within(header).getByRole('button', { name: 'Menu' })
    fireEvent.click(burger)
    const menu = await screen.findByRole('dialog')
    // The sheet has a visible title, not an empty strip above the links.
    expect(within(menu).getByRole('heading', { name: 'Menu' })).toBeTruthy()
    expect(within(menu).getByRole('link', { name: 'Calendar' })).toBeTruthy()
    expect(within(menu).getByRole('button', { name: 'Sign out' })).toBeTruthy()
    expect(within(menu).getByRole('button', { name: /Language/ })).toBeTruthy()
    // The page you are on is marked, and the two groups are told apart.
    expect(
      within(menu)
        .getByRole('link', { name: 'Today' })
        .getAttribute('aria-current'),
    ).toBe('page')
    expect(
      within(menu)
        .getByRole('link', { name: 'Calendar' })
        .getAttribute('aria-current'),
    ).toBeNull()
    expect(within(menu).getAllByRole('separator')).toHaveLength(1)
    const legal = within(menu).getByRole('navigation', {
      name: 'Legal documents',
    })
    expect(
      within(legal)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '/legal/terms',
      '/legal/privacy',
      '/legal/refunds',
      '/legal/dpa',
      '/legal/subprocessors',
    ])

    fireEvent.click(within(menu).getByRole('link', { name: 'Calendar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(burger)
  } finally {
    setViewport(DESKTOP)
  }
})

test('on a phone the menu closes when the page changes without it (the Back button)', async () => {
  setViewport({ width: 390, height: 844 })
  try {
    fakeApi({ 'GET /api/me': [200, account] })
    const { router } = renderApp('/today')
    const header = await screen.findByRole('banner')
    fireEvent.click(within(header).getByRole('button', { name: 'Menu' }))
    await screen.findByRole('dialog')

    await act(() => router.navigate({ to: '/calendar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  } finally {
    setViewport(DESKTOP)
  }
})

test('on a phone the menu of an account without a business has sign out and no navigation', async () => {
  setViewport({ width: 390, height: 844 })
  try {
    fakeApi({ 'GET /api/me': [200, { ...account, businesses: [] }] })
    renderApp('/today')
    const header = await screen.findByRole('banner')
    fireEvent.click(await within(header).findByRole('button', { name: 'Menu' }))
    const menu = await screen.findByRole('dialog')

    expect(within(menu).getByRole('button', { name: 'Sign out' })).toBeTruthy()
    expect(
      within(menu).queryByRole('navigation', { name: 'Cabinet' }),
    ).toBeNull()
  } finally {
    setViewport(DESKTOP)
  }
})
