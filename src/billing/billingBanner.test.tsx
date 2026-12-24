// @vitest-environment happy-dom
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { account, billing, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

const route = `GET /api/businesses/${account.businesses[0].id}/billing`
const asRole = (role: string) => ({
  ...account,
  businesses: [{ ...account.businesses[0], role }],
})
const now = new Date('2027-01-03T08:00:00.000Z')
const inDays = (days: number) =>
  new Date(now.getTime() + days * 86_400_000).toISOString()

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

// The owner's /settings and a master's /notifications need nothing but /me.
const showFor = async (role: string, over: object, path = '/notifications') => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  const api = fakeApi({
    'GET /api/me': [200, asRole(role)],
    [route]: [200, { ...billing, ...over }],
  })
  renderApp(path)
  return api
}

test('the owner of a trial that ends in 2 days is told the date and sent to the subscription', async () => {
  await showFor('OWNER', { state: 'trial', trialEndsAt: inDays(2) })

  const banner = await screen.findByRole('status', {
    name: 'Subscription notice',
  })
  expect(
    within(banner).getByText('Your free trial ends on January 5'),
  ).toBeTruthy()
  expect(
    within(banner)
      .getByRole('link', { name: 'Subscription' })
      .getAttribute('href'),
  ).toBe('/billing')
})

test('a master sees the same warning and is told to ask the owner', async () => {
  await showFor('MASTER', { state: 'trial', trialEndsAt: inDays(2) })

  const banner = await screen.findByRole('status', {
    name: 'Subscription notice',
  })
  expect(within(banner).getByText('Ask the business owner')).toBeTruthy()
  expect(within(banner).queryByRole('link')).toBeNull()
})

test.each([
  ['pastDue', 'The last payment didn’t go through'],
  ['expired', 'The subscription has ended: new bookings are off'],
])('a %s subscription is announced to everyone', async (state, text) => {
  await showFor('ADMIN', { state })

  expect(
    within(
      await screen.findByRole('status', { name: 'Subscription notice' }),
    ).getByText(text),
  ).toBeTruthy()
})

test('a trial with 5 days left, a paying or a free business have no banner', async () => {
  for (const over of [
    { state: 'trial', trialEndsAt: inDays(5) },
    { state: 'active' },
    { state: 'exempt' },
  ]) {
    const api = await showFor('OWNER', over)
    // Answered, and given a moment to render.
    await waitFor(() =>
      expect(api.calls.map((call) => call.route)).toContain(route),
    )
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(
      screen.queryByRole('status', { name: 'Subscription notice' }),
    ).toBeNull()
    cleanup()
  }
})

test('a trial that ended while the page was open still shows the banner', async () => {
  await showFor('OWNER', { state: 'trial', trialEndsAt: inDays(-1) })

  expect(
    await screen.findByText('The subscription has ended: new bookings are off'),
  ).toBeTruthy()
})
