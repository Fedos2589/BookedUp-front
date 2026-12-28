// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { account, deferredAnswer, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const RESEND = 'POST /api/me/email/verification'
const unconfirmed = { ...account, confirmEmail: true }
const ASK = 'Confirm anna@example.com to get notifications by email'

const banner = () => screen.findByRole('region', { name: 'Email confirmation' })

const resend = async () =>
  fireEvent.click(
    within(await banner()).getByRole('button', {
      name: 'Send the letter again',
    }),
  )

test('an unconfirmed address is named, on a cabinet page', async () => {
  fakeApi({ 'GET /api/me': [200, unconfirmed] })
  renderApp('/notifications')

  expect(within(await banner()).getByText(ASK)).toBeTruthy()
})

test('the banner is there without a business too', async () => {
  fakeApi({ 'GET /api/me': [200, { ...unconfirmed, businesses: [] }] })
  renderApp('/today')

  expect(within(await banner()).getByText(ASK)).toBeTruthy()
})

test('no banner for a confirmed address', async () => {
  fakeApi({ 'GET /api/me': [200, { ...account, businesses: [] }] })
  renderApp('/today')

  await screen.findByRole('heading', { level: 1 })
  expect(
    screen.queryByRole('region', { name: 'Email confirmation' }),
  ).toBeNull()
})

test('a sent letter is said so and the button waits a minute', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const api = fakeApi({ 'GET /api/me': [200, unconfirmed], [RESEND]: [204] })
  renderApp('/notifications')

  await resend()

  const box = await banner()
  expect(await within(box).findByText('Sent')).toBeTruthy()
  const waiting = within(box).getByRole('button', {
    name: /Send again in \d+ s/,
  })
  expect((waiting as HTMLButtonElement).disabled).toBe(true)

  await act(() => vi.advanceTimersByTimeAsync(61_000))

  await resend()
  expect(api.calls.filter((c) => c.route === RESEND)).toHaveLength(2)
})

test('a second press while the letter is on its way sends nothing more', async () => {
  const later = deferredAnswer()
  const api = fakeApi({
    'GET /api/me': [200, unconfirmed],
    [RESEND]: later.answer,
  })
  renderApp('/notifications')

  await resend()
  await resend()

  expect(api.calls.filter((c) => c.route === RESEND)).toHaveLength(1)
  await act(async () => later.send([204]))
})

test.each([
  [429, 'Too often. Try again later.'],
  [500, 'Something went wrong. Try again.'],
])('a %i is said and the button works again', async (status, text) => {
  fakeApi({ 'GET /api/me': [200, unconfirmed], [RESEND]: [status] })
  renderApp('/notifications')

  await resend()

  const box = await banner()
  expect(await within(box).findByText(text)).toBeTruthy()
  const button = within(box).getByRole('button', {
    name: 'Send the letter again',
  })
  expect((button as HTMLButtonElement).disabled).toBe(false)
})

test('the banner goes once the address was confirmed in another tab', async () => {
  const api = fakeApi({ 'GET /api/me': [200, unconfirmed] })
  const { queryClient } = renderApp('/notifications')
  await banner()

  api.set('GET /api/me', [200, account])
  // What coming back to the tab does for a stale query.
  await act(() => queryClient.refetchQueries({ queryKey: ['/api/me'] }))

  expect(
    screen.queryByRole('region', { name: 'Email confirmation' }),
  ).toBeNull()
})

test('a resend for an address confirmed elsewhere takes the banner away', async () => {
  const api = fakeApi({ 'GET /api/me': [200, unconfirmed], [RESEND]: [204] })
  renderApp('/notifications')
  await banner()
  api.set('GET /api/me', [200, account])

  await resend()

  await waitFor(() =>
    expect(
      screen.queryByRole('region', { name: 'Email confirmation' }),
    ).toBeNull(),
  )
})
