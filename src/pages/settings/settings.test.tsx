// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('the settings show the business, its booking page and its time zone', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
  })
  renderApp('/settings')

  expect(
    await screen.findByRole('heading', { name: 'Business settings' }),
  ).toBeTruthy()
  expect(screen.getByText('Judo Kids')).toBeTruthy()
  expect(
    screen.getByText(`${window.location.host}/book/judo-kids`),
  ).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy()
  // The zone in words, not the IANA id.
  expect(screen.getByText(/^Indochina Time \(UTC\+7\)$/)).toBeTruthy()
  expect(screen.queryByText('Asia/Bangkok')).toBeNull()
  expect(screen.getByText(/^It’s \d\d:\d\d there now$/)).toBeTruthy()
  // Everything shown comes with GET /me (review of #4): the page asks for
  // nothing else. The header asks the owner's billing state, for its link.
  await waitFor(() =>
    expect(new Set(api.calls.map((call) => call.route))).toEqual(
      new Set([
        'GET /api/me',
        `GET /api/businesses/${account.businesses[0].id}/billing`,
      ]),
    ),
  )
})

// The burger is phones only: on a wide screen the documents are found here.
test('the settings link the legal documents, in a new tab', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  renderApp('/settings')

  const legal = await screen.findByRole('navigation', {
    name: 'Legal documents',
  })
  const links = within(legal).getAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/legal/terms',
    '/legal/privacy',
    '/legal/refunds',
    '/legal/dpa',
    '/legal/subprocessors',
  ])
  expect(links.map((link) => link.getAttribute('target'))).toEqual(
    Array(5).fill('_blank'),
  )
  expect(screen.getByRole('heading', { name: 'Legal' })).toBeTruthy()
})

test('the cabinet links to the settings and back', async () => {
  fakeApi({
    'GET /api/me': [200, account],
  })
  const { router } = renderApp('/today')
  await screen.findByRole('heading', { name: /^Today, / })

  fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
  await screen.findByRole('heading', { name: 'Business settings' })
  expect(router.state.location.pathname).toBe('/settings')

  fireEvent.click(screen.getByRole('link', { name: 'Today' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
})

test('a guest opening the settings is sent to sign in', async () => {
  fakeApi({ 'GET /api/me': [401] })
  const { router } = renderApp('/settings')

  await screen.findByRole('heading', { name: 'Sign in' })
  expect(router.state.location.pathname).toBe('/sign-in')
})

test('when the session check fails, the settings offer to try again', async () => {
  const api = fakeApi({ 'GET /api/me': [502] })
  renderApp('/settings')

  expect(
    await screen.findByRole('heading', { name: "Couldn't load your account" }),
  ).toBeTruthy()
  api.set('GET /api/me', [200, account])
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(
    await screen.findByRole('heading', { name: 'Business settings' }),
  ).toBeTruthy()
})

test('a time zone this browser does not know still shows, without a time', async () => {
  const unknownZone = 'Mars/Olympus_Mons'
  fakeApi({
    'GET /api/me': [
      200,
      {
        ...account,
        businesses: [{ ...account.businesses[0], timeZone: unknownZone }],
      },
    ],
  })
  renderApp('/settings')

  expect(await screen.findByText(unknownZone)).toBeTruthy()
  expect(screen.getByText('Judo Kids')).toBeTruthy()
  expect(screen.queryByText(/there now$/)).toBeNull()
})

test('the time zone is named in the account language', async () => {
  fakeApi({
    'GET /api/me': [
      200,
      {
        ...account,
        user: { ...account.user, locale: 'ru' },
        businesses: [{ ...account.businesses[0], timeZone: 'Europe/Moscow' }],
      },
    ],
  })
  renderApp('/settings')

  expect(await screen.findByText(/^Москва/)).toBeTruthy()
  expect(screen.queryByText('Europe/Moscow')).toBeNull()
})

test('the name and the time zone say they cannot be changed', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  renderApp('/settings')
  await screen.findByRole('heading', { name: 'Business settings' })

  const links = screen.getAllByRole('link', {
    name: 'support@bookedup.live',
  })
  expect(links).toHaveLength(2)
  expect(links[0].getAttribute('href')).toBe('mailto:support@bookedup.live')
})
