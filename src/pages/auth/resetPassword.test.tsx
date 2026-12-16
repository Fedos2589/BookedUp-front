// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { hasUnsavedInput } from '@/pwa/unsavedInput'
import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const CONFIRM = 'POST /api/auth/password-reset/confirm'
const TOKEN = 'aB3-_'.repeat(8) + 'xyz' // 43 characters

function save(password: string) {
  fireEvent.change(screen.getByLabelText('New password'), {
    target: { value: password },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
}

test('the new password says its minimum from the start', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp(`/reset-password?token=${TOKEN}`)

  expect(await screen.findByText('At least 8 characters')).toBeTruthy()
})

test('a token of the wrong shape shows the invalid screen without a request', async () => {
  const api = fakeApi({ 'GET /api/me': [401] })
  renderApp('/reset-password?token=short')

  expect(
    await screen.findByRole('heading', { name: 'This link is not valid' }),
  ).toBeTruthy()
  expect(screen.queryByLabelText('New password')).toBeNull()
  expect(
    screen
      .getByRole('link', { name: 'Ask for a new link' })
      .getAttribute('href'),
  ).toBe('/forgot-password')
  expect(api.calls.some((c) => c.route === CONFIRM)).toBe(false)
})

test('a missing token is the same invalid screen', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/reset-password')

  expect(
    await screen.findByRole('heading', { name: 'This link is not valid' }),
  ).toBeTruthy()
})

test('saving posts the token and password, then lands on sign-in with a notice', async () => {
  const api = fakeApi({ 'GET /api/me': [401], [CONFIRM]: [204] })
  const { router } = renderApp(`/reset-password?token=${TOKEN}`)
  await screen.findByRole('heading', { name: 'Set a new password' })

  save('a new password')

  expect(
    await screen.findByText('Password changed. Sign in with the new one.'),
  ).toBeTruthy()
  expect(router.state.location.pathname).toBe('/sign-in')
  expect(api.calls).toContainEqual({
    route: CONFIRM,
    body: { token: TOKEN, password: 'a new password' },
  })
})

test('a signed-in user may reset too', async () => {
  fakeApi({ 'GET /api/me': [200, account], [CONFIRM]: [204] })
  const { router } = renderApp(`/reset-password?token=${TOKEN}`)

  expect(await screen.findByLabelText('New password')).toBeTruthy()
  expect(router.state.location.pathname).toBe('/reset-password')
})

test('an expired or used link says so and offers a new one', async () => {
  fakeApi({
    'GET /api/me': [401],
    [CONFIRM]: [404, { statusCode: 404, code: 'resetLinkInvalid' }],
  })
  renderApp(`/reset-password?token=${TOKEN}`)
  await screen.findByRole('heading', { name: 'Set a new password' })

  save('a new password')

  expect(
    await screen.findByRole('heading', {
      name: 'The link expired or was already used',
    }),
  ).toBeTruthy()
  expect(
    screen
      .getByRole('link', { name: 'Ask for a new link' })
      .getAttribute('href'),
  ).toBe('/forgot-password')
})

test('too many attempts show the limit text and keep the form', async () => {
  fakeApi({ 'GET /api/me': [401], [CONFIRM]: [429] })
  renderApp(`/reset-password?token=${TOKEN}`)
  await screen.findByRole('heading', { name: 'Set a new password' })

  save('a new password')

  expect(
    await screen.findByText('Too many attempts. Try again later.'),
  ).toBeTruthy()
  expect(screen.getByLabelText('New password')).toBeTruthy()
})

test('a password of 7 characters is not sent', async () => {
  const api = fakeApi({ 'GET /api/me': [401], [CONFIRM]: [204] })
  renderApp(`/reset-password?token=${TOKEN}`)
  await screen.findByRole('heading', { name: 'Set a new password' })

  save('1234567')

  expect(await screen.findByText('At least 8 characters')).toBeTruthy()
  expect(api.calls.some((c) => c.route === CONFIRM)).toBe(false)
})

test('a rejected password (400) is shown at the field, not as a general failure', async () => {
  fakeApi({ 'GET /api/me': [401], [CONFIRM]: [400] })
  renderApp(`/reset-password?token=${TOKEN}`)
  await screen.findByRole('heading', { name: 'Set a new password' })

  save('a new password')

  expect(await screen.findByText('Check this field')).toBeTruthy()
  expect(screen.queryByText('Something went wrong. Try again.')).toBeNull()
})

test('the expired screen takes focus and does not hold back an app update', async () => {
  fakeApi({ 'GET /api/me': [401], [CONFIRM]: [404] })
  renderApp(`/reset-password?token=${TOKEN}`)
  await screen.findByRole('heading', { name: 'Set a new password' })

  save('a new password')

  const heading = await screen.findByRole('heading', {
    name: 'The link expired or was already used',
  })
  expect(document.activeElement).toBe(heading)
  expect(hasUnsavedInput()).toBe(false)
})
