import { expect, test, vi } from 'vitest'

import {
  initMonitoring,
  scrubBreadcrumb,
  scrubCapture,
  scrubSecretTokens,
} from './monitoring'

const TOKEN = 'gZSff5LUn1PJSpUmEuQ2akYnZ4o62dkMZpTp_SXDcx8'

// Review of #8 — finding 3: an invitation token lets anyone join a team, and
// the back keeps only its hash; analytics must not get it in clear.
test.each([
  [`https://app.test/invite/${TOKEN}`, 'https://app.test/invite/:token'],
  [`/api/invitations/${TOKEN}/accept`, '/api/invitations/:token/accept'],
  [`/sign-in?invitation=${TOKEN}&x=1`, '/sign-in?invitation=:token&x=1'],
  // A client's manage link lets anyone cancel or move the booking.
  [
    `https://app.test/book/judo/manage/${TOKEN}`,
    'https://app.test/book/judo/manage/:token',
  ],
  [
    `/api/public/bookings/${TOKEN}/cancel`,
    '/api/public/bookings/:token/cancel',
  ],
  // A Paddle payment link opens that unpaid transaction for whoever holds it.
  [
    'https://app.test/pay?_ptxn=txn_01hxyz',
    'https://app.test/pay?_ptxn=:token',
  ],
  ['/team', '/team'],
  // Review of #70: a reset link's token sets a new password for whoever holds it.
  [
    `https://app.test/reset-password?token=${TOKEN}`,
    'https://app.test/reset-password?token=:token',
  ],
  // The typed address travels to /forgot-password; it is personal data.
  [
    'https://app.test/forgot-password?email=anna%40example.com',
    'https://app.test/forgot-password?email=:email',
  ],
  [
    '/forgot-password?email=a%2Bb@x.io&x=1',
    '/forgot-password?email=:email&x=1',
  ],
])('%s is reported as %s', (url, scrubbed) => {
  expect(scrubSecretTokens(url)).toBe(scrubbed)
})

test('a PostHog event loses the token in every URL property', () => {
  const event = scrubCapture({
    uuid: '00000000-0000-4000-8000-000000000000',
    event: '$pageview',
    properties: {
      $current_url: `https://app.test/invite/${TOKEN}`,
      $pathname: `/invite/${TOKEN}`,
      $referrer: `https://app.test/sign-in?invitation=${TOKEN}`,
      count: 1,
    },
    $set_once: { $initial_current_url: `https://app.test/invite/${TOKEN}` },
  })

  expect(JSON.stringify(event)).not.toContain(TOKEN)
  expect(event?.properties.count).toBe(1)
})

test('a Sentry breadcrumb loses the token in its URLs', () => {
  const crumb = scrubBreadcrumb({
    category: 'navigation',
    data: {
      from: `/invite/${TOKEN}`,
      to: '/',
      url: `/api/invitations/${TOKEN}`,
    },
  })

  expect(JSON.stringify(crumb)).not.toContain(TOKEN)
})

const { posthogInit, sentryInit } = vi.hoisted(() => ({
  posthogInit: vi.fn(),
  sentryInit: vi.fn(),
}))
vi.mock('posthog-js', () => ({ default: { init: posthogInit } }))
vi.mock('@sentry/react', () => ({ init: sentryInit }))

test('both services are started with the scrubbing in place', () => {
  vi.stubEnv('VITE_POSTHOG_KEY', 'key')
  vi.stubEnv('VITE_SENTRY_DSN', 'https://dsn.test/1')
  initMonitoring()
  vi.unstubAllEnvs()

  const url = `https://app.test/invite/${TOKEN}`
  const { before_send } = posthogInit.mock.calls[0][1]
  const { beforeSend, beforeBreadcrumb } = sentryInit.mock.calls[0][0]
  const sent = [
    before_send({
      uuid: '1',
      event: '$pageview',
      properties: { $current_url: url },
    }),
    beforeSend({ request: { url } }),
    beforeBreadcrumb({ data: { to: url } }),
  ]
  expect(JSON.stringify(sent)).not.toContain(TOKEN)
})
