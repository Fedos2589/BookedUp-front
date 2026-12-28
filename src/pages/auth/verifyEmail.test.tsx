// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const CONFIRM = 'POST /api/auth/email-verification/confirm'
const TOKEN = 'aB3-_'.repeat(8) + 'xyz' // 43 characters
const BROKEN = 'This link does not work'

const confirm = async () =>
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm email' }))

test('opening the link sends nothing until the button is pressed', async () => {
  const api = fakeApi({ 'GET /api/me': [401], [CONFIRM]: [204] })
  renderApp(`/verify-email?token=${TOKEN}`)

  await screen.findByRole('button', { name: 'Confirm email' })

  expect(api.calls.some((c) => c.route === CONFIRM)).toBe(false)
})

test('a confirmed email is said so, with a way to the cabinet, and /me is read again', async () => {
  const api = fakeApi({ 'GET /api/me': [200, account], [CONFIRM]: [204] })
  const { queryClient } = renderApp(`/verify-email?token=${TOKEN}`)
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

  await confirm()

  const heading = await screen.findByRole('heading', {
    name: 'Email confirmed',
  })
  expect(document.activeElement).toBe(heading)
  expect(
    screen.getByRole('link', { name: 'Open the cabinet' }).getAttribute('href'),
  ).toBe('/today')
  expect(api.calls).toContainEqual({ route: CONFIRM, body: { token: TOKEN } })
  await waitFor(() =>
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['/api/me'] }),
  )
})

test('a used or expired link says so and leads to the cabinet', async () => {
  fakeApi({
    'GET /api/me': [401],
    [CONFIRM]: [404, { statusCode: 404, code: 'verifyLinkInvalid' }],
  })
  renderApp(`/verify-email?token=${TOKEN}`)

  await confirm()

  expect(await screen.findByRole('heading', { name: BROKEN })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Open the cabinet' })).toBeTruthy()
})

test('a missing token is the same screen without a request', async () => {
  const api = fakeApi({ 'GET /api/me': [401] })
  renderApp('/verify-email')

  expect(await screen.findByRole('heading', { name: BROKEN })).toBeTruthy()
  expect(api.calls.some((c) => c.route === CONFIRM)).toBe(false)
})

test('too many attempts keep the button and say the limit', async () => {
  fakeApi({ 'GET /api/me': [401], [CONFIRM]: [429] })
  renderApp(`/verify-email?token=${TOKEN}`)

  await confirm()

  expect(
    await screen.findByText('Too many attempts. Try again later.'),
  ).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Confirm email' })).toBeTruthy()
})
