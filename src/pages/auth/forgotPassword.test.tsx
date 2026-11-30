// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const REQUEST = 'POST /api/auth/password-reset'

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

test('the link on sign-in carries the typed email', async () => {
  fakeApi({ 'GET /api/me': [401] })
  const { router } = renderApp('/sign-in')
  await screen.findByRole('heading', { name: 'Sign in' })

  fill('Email', 'anna@example.com')
  fireEvent.click(screen.getByRole('link', { name: 'Forgot password?' }))

  expect(
    await screen.findByRole('heading', { name: 'Reset your password' }),
  ).toBeTruthy()
  expect(router.state.location.pathname).toBe('/forgot-password')
  expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe(
    'anna@example.com',
  )
})

test('an email longer than the back accepts is dropped from the link', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp(`/forgot-password?email=${'a'.repeat(250)}@example.com`)

  await screen.findByRole('heading', { name: 'Reset your password' })
  expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('')
})

test('sending asks for the link and shows where it went', async () => {
  const api = fakeApi({ 'GET /api/me': [401], [REQUEST]: [204] })
  renderApp('/forgot-password')
  await screen.findByRole('heading', { name: 'Reset your password' })

  fill('Email', 'anna@example.com')
  fireEvent.click(screen.getByRole('button', { name: 'Send link' }))

  expect(await screen.findByText(/anna@example\.com/)).toBeTruthy()
  expect(api.calls).toContainEqual({
    route: REQUEST,
    body: { email: 'anna@example.com' },
  })
  expect(screen.getByRole('link', { name: 'Back to sign-in' })).toBeTruthy()
})

test('«Send again» waits a minute, then asks for the same address', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
  const api = fakeApi({ 'GET /api/me': [401], [REQUEST]: [204] })
  renderApp('/forgot-password')
  await screen.findByRole('heading', { name: 'Reset your password' })
  fill('Email', 'anna@example.com')
  fireEvent.click(screen.getByRole('button', { name: 'Send link' }))
  await screen.findByText(/anna@example\.com/)

  const again = () =>
    screen.getByRole('button', { name: /Send again/ }) as HTMLButtonElement
  expect(again().disabled).toBe(true)
  expect(again().textContent).toContain('60')

  await act(async () => {
    vi.advanceTimersByTime(59_000)
  })
  expect(again().disabled).toBe(true)

  await act(async () => {
    vi.advanceTimersByTime(1_000)
  })
  expect(again().disabled).toBe(false)

  fireEvent.click(again())
  await act(async () => {})
  expect(api.calls.filter((c) => c.route === REQUEST)).toEqual([
    { route: REQUEST, body: { email: 'anna@example.com' } },
    { route: REQUEST, body: { email: 'anna@example.com' } },
  ])
  expect(again().disabled).toBe(true)
})

test('too many requests show the limit text and keep the form', async () => {
  fakeApi({ 'GET /api/me': [401], [REQUEST]: [429] })
  renderApp('/forgot-password')
  await screen.findByRole('heading', { name: 'Reset your password' })

  fill('Email', 'anna@example.com')
  fireEvent.click(screen.getByRole('button', { name: 'Send link' }))

  expect(
    await screen.findByText('Too many attempts. Try again later.'),
  ).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Send link' })).toBeTruthy()
})

test('an invalid email is not sent', async () => {
  const api = fakeApi({ 'GET /api/me': [401], [REQUEST]: [204] })
  renderApp('/forgot-password')
  await screen.findByRole('heading', { name: 'Reset your password' })

  fill('Email', 'not-an-email')
  fireEvent.click(screen.getByRole('button', { name: 'Send link' }))

  expect(await screen.findByText('Enter a valid email')).toBeTruthy()
  expect(api.calls.some((c) => c.route === REQUEST)).toBe(false)
})
