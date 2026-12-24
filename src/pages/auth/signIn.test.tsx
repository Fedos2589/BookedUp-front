// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { getMeControllerMeQueryKey } from '@/api/account/account'
import i18n from '@/i18n'
import { hasUnsavedInput } from '@/pwa/unsavedInput'
import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

test('a guest opening the dashboard is sent to sign in', async () => {
  fakeApi({ 'GET /api/me': [401] })
  const { router } = renderApp('/today')

  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/sign-in')
})

test('signing in opens the dashboard of the business', async () => {
  const api = fakeApi({
    'GET /api/me': [401],
    'POST /api/auth/sign-in': [200, account],
  })
  const { router } = renderApp('/sign-in')
  await screen.findByRole('heading', { name: 'Sign in' })

  fill('Email', 'anna@example.com')
  fill('Password', 'correct horse')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByRole('heading', { name: /^Today, / })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/today')
  expect(api.calls).toContainEqual({
    route: 'POST /api/auth/sign-in',
    body: { email: 'anna@example.com', password: 'correct horse' },
  })
})

test('a wrong password is reported and the form stays', async () => {
  fakeApi({ 'GET /api/me': [401], 'POST /api/auth/sign-in': [401] })
  const { router } = renderApp('/sign-in')
  await screen.findByRole('heading', { name: 'Sign in' })

  fill('Email', 'anna@example.com')
  fill('Password', 'wrong')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByText('Invalid email or password')).toBeTruthy()
  expect(router.state.location.pathname).toBe('/sign-in')
  // Both fields are marked, the way out sits right under the error.
  expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe(
    'true',
  )
  expect(screen.getByLabelText('Password').getAttribute('aria-invalid')).toBe(
    'true',
  )
  expect(screen.getByRole('link', { name: 'Forgot password?' })).toBeTruthy()
})

test('a wrong password puts the focus on the password; an empty one after it says «required»', async () => {
  fakeApi({ 'GET /api/me': [401], 'POST /api/auth/sign-in': [401] })
  renderApp('/sign-in')
  await screen.findByRole('heading', { name: 'Sign in' })
  fill('Email', 'anna@example.com')
  fill('Password', 'wrong')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByText('Invalid email or password')

  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByLabelText('Password')),
  )
  fill('Password', '')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByText('Required')).toBeTruthy()
  expect(screen.queryByText('Invalid email or password')).toBeNull()
})

test('an invalid email is caught before any request', async () => {
  const api = fakeApi({ 'GET /api/me': [401] })
  renderApp('/sign-in')
  await screen.findByRole('heading', { name: 'Sign in' })

  fill('Email', 'anna')
  fill('Password', 'whatever')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByText('Enter a valid email')).toBeTruthy()
  expect(api.calls.map((c) => c.route)).not.toContain('POST /api/auth/sign-in')
})

test('a signed-in owner opening sign in lands on the dashboard', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  const { router } = renderApp('/sign-in')

  expect(await screen.findByRole('heading', { name: /^Today, / })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/today')
})

test('signing out returns to sign in and forgets the account', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
    'POST /api/auth/sign-out': [204],
  })
  const { router, queryClient } = renderApp('/today')
  await screen.findByRole('heading', { name: /^Today, / })
  api.set('GET /api/me', [401])

  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

  // With the account still cached, sign in would bounce back to the dashboard.
  await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'))
  expect(queryClient.getQueryData(getMeControllerMeQueryKey())).toBeUndefined()
})

test('when the session check fails, the cabinet offers to try again', async () => {
  const api = fakeApi({ 'GET /api/me': [502] })
  renderApp('/today')

  const retry = await screen.findByRole('button', { name: 'Try again' })
  api.set('GET /api/me', [200, account])
  fireEvent.click(retry)

  expect(await screen.findByRole('heading', { name: /^Today, / })).toBeTruthy()
})

// Review #1: every retry of the session check is seconds of blank page.
test('with the back down, the session check asks at most twice', async () => {
  const api = fakeApi({ 'GET /api/me': [502] })
  renderApp('/sign-in')

  await screen.findByRole('heading', { name: 'Sign in' })
  expect(api.calls.filter((c) => c.route === 'GET /api/me').length).toBe(2)
})

// A 401 is an answer: no retry, so a guest waits for no backoff (once on
// /today, once more on /sign-in, whose check finds no account cached).
test('a guest is redirected after one session check per page', async () => {
  const api = fakeApi({ 'GET /api/me': [401] })
  renderApp('/today')

  await screen.findByRole('heading', { name: 'Sign in' })
  expect(api.calls.filter((c) => c.route === 'GET /api/me').length).toBe(2)
})

// Review #2: a session ended elsewhere (another tab, expiry).
test('a session that ended elsewhere sends the cabinet to sign in on its next check', async () => {
  const api = fakeApi({ 'GET /api/me': [200, account] })
  const { router, queryClient } = renderApp('/today')
  await screen.findByRole('heading', { name: /^Today, / })
  api.set('GET /api/me', [401])

  await queryClient.invalidateQueries()

  await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'))
  expect(queryClient.getQueryData(getMeControllerMeQueryKey())).toBeUndefined()
})

test('a cached account older than 30 s is checked again before bouncing from sign in', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    const api = fakeApi({ 'GET /api/me': [200, account] })
    const { router } = renderApp('/today')
    await screen.findByRole('heading', { name: /^Today, / })
    api.set('GET /api/me', [401])
    vi.setSystemTime(Date.now() + 31_000)

    await router.navigate({ to: '/sign-in' })

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/sign-in')
  } finally {
    vi.useRealTimers()
  }
})

// Review #3.
test('a failed sign out is reported and the owner stays', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    'POST /api/auth/sign-out': [503],
  })
  const { router } = renderApp('/today')
  await screen.findByRole('heading', { name: /^Today, / })

  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

  expect(
    await screen.findByText('Something went wrong. Try again.'),
  ).toBeTruthy()
  expect(router.state.location.pathname).toBe('/today')
})

// A new app version reloads the page: typed input holds it back (src/pwa).
test('typed input holds back an app update until the form is gone', async () => {
  fakeApi({
    'GET /api/me': [401],
    'POST /api/auth/sign-in': [200, account],
  })
  renderApp('/sign-in')
  await screen.findByRole('heading', { name: 'Sign in' })
  expect(hasUnsavedInput()).toBe(false)

  fill('Email', 'anna@example.com')
  expect(hasUnsavedInput()).toBe(true)

  fill('Password', 'correct horse')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByRole('heading', { name: /^Today, / })
  expect(hasUnsavedInput()).toBe(false)
})

test('the password can be shown and hidden, without submitting', async () => {
  const api = fakeApi({ 'GET /api/me': [401] })
  renderApp('/sign-in')
  await screen.findByRole('heading', { name: 'Sign in' })

  const password = screen.getByLabelText('Password')
  const toggle = screen.getByRole('button', { name: 'Show password' })
  expect(password.getAttribute('type')).toBe('password')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  fireEvent.click(toggle)
  expect(password.getAttribute('type')).toBe('text')
  expect(toggle.getAttribute('aria-pressed')).toBe('true')

  fireEvent.click(toggle)
  expect(password.getAttribute('type')).toBe('password')
  expect(api.calls.map((call) => call.route)).toEqual(['GET /api/me'])
})

test("signing in switches the interface to the account's language at once", async () => {
  fakeApi({
    'GET /api/me': [401],
    'POST /api/auth/sign-in': [
      200,
      { ...account, user: { ...account.user, locale: 'ru' } },
    ],
  })
  renderApp('/sign-in')
  await screen.findByRole('heading', { name: 'Sign in' })

  try {
    fill('Email', 'anna@example.com')
    fill('Password', 'correct horse')
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('button', { name: 'Выйти' })).toBeTruthy()
    expect(document.documentElement.lang).toBe('ru')
  } finally {
    await i18n.changeLanguage('en')
  }
})
