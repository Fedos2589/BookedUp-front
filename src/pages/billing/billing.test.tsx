// @vitest-environment happy-dom
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import i18n from '@/i18n'
import { account, billing, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

const route = `GET /api/businesses/${account.businesses[0].id}/billing`
const asRole = (role: string) => ({
  ...account,
  businesses: [{ ...account.businesses[0], role }],
})
const nav = () => screen.findByRole('navigation', { name: 'Cabinet' })

afterEach(async () => {
  cleanup()
  vi.unstubAllGlobals()
  await i18n.changeLanguage('en')
})

test('an admin has no billing link, and the address lands on the dashboard', async () => {
  const api = fakeApi({
    'GET /api/me': [200, asRole('ADMIN')],
    [route]: [200, { ...billing, state: 'trial' }],
  })
  const { router } = renderApp('/billing')

  await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  expect(
    within(await nav())
      .queryAllByRole('link')
      .map((link) => link.getAttribute('href')),
  ).not.toContain('/billing')
  expect(api.calls.map((call) => call.route)).not.toContain(route)
})

test('a business that pays nothing says so, and has no link to the page', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [200, billing] })
  renderApp('/billing')

  expect(await screen.findByText('Free forever')).toBeTruthy()
  expect(
    within(await nav())
      .getAllByRole('link')
      .map((link) => link.getAttribute('href')),
  ).not.toContain('/billing')
})

test('on a trial the owner sees the day it ends on the business’s clock, and the link', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    // 22:00 UTC is already the next day in Bangkok (UTC+7).
    [route]: [
      200,
      { ...billing, state: 'trial', trialEndsAt: '2027-01-05T22:00:00.000Z' },
    ],
  })
  renderApp('/billing')

  expect(await screen.findByText('Free trial')).toBeTruthy()
  expect(screen.getByText(/Ends on January 6\./)).toBeTruthy()
  await waitFor(async () =>
    expect(
      within(await nav())
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toContain('/billing'),
  )
})

test('an active plan shows its name and the next payment', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [
      200,
      {
        ...billing,
        state: 'active',
        subscription: {
          plan: 'PRO',
          interval: 'MONTH',
          status: 'ACTIVE',
          currentPeriodEndsAt: '2027-02-12T10:00:00.000Z',
          cancelAt: null,
        },
      },
    ],
  })
  renderApp('/billing')

  expect(await screen.findByText('Plan Pro')).toBeTruthy()
  expect(screen.getByText('Next payment on February 12')).toBeTruthy()
})

test('a failed payment and a lapsed subscription each warn', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, { ...billing, state: 'pastDue' }],
  })
  renderApp('/billing')
  expect(await screen.findByText('Payment didn’t go through')).toBeTruthy()
  cleanup()

  fakeApi({
    'GET /api/me': [200, account],
    [route]: [200, { ...billing, state: 'expired' }],
  })
  renderApp('/billing')
  expect(await screen.findByText('Subscription ended')).toBeTruthy()
})

test('the Russian page says the same in Russian', async () => {
  await i18n.changeLanguage('ru')
  fakeApi({
    'GET /api/me': [
      200,
      { ...account, user: { ...account.user, locale: 'ru' } },
    ],
    [route]: [200, billing],
  })
  renderApp('/billing')

  expect(await screen.findByText('Бесплатно навсегда')).toBeTruthy()
})

test('a failed load offers to try again', async () => {
  fakeApi({ 'GET /api/me': [200, account], [route]: [500, {}] })
  renderApp('/billing')

  expect(await screen.findByText('Couldn’t load the subscription')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
})
