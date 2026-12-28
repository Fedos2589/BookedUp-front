// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { hasUnsavedInput } from '@/pwa/unsavedInput'
import { account, deferredAnswer, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const CHANGE = 'PUT /api/me/email'
const RESEND = 'POST /api/me/email/verification'
const unconfirmed = { ...account, confirmEmail: true }
const NEW = 'anna@new.example.com'

const banner = () => screen.findByRole('region', { name: 'Email confirmation' })

const openDialog = async () => {
  fireEvent.click(
    within(await banner()).getByRole('button', { name: 'Change the address' }),
  )
  return screen.findByRole('dialog', { name: 'Change the address' })
}

function save(dialog: HTMLElement, email: string, password: string) {
  const form = within(dialog)
  fireEvent.change(form.getByLabelText('New email'), {
    target: { value: email },
  })
  fireEvent.change(form.getByLabelText('Current password'), {
    target: { value: password },
  })
  fireEvent.click(form.getByRole('button', { name: 'Save' }))
}

test.each([
  ['email', 'This email is already registered'],
  ['password', 'Wrong password'],
])('a 409 on the %s is said at that field', async (field, text) => {
  fakeApi({
    'GET /api/me': [200, unconfirmed],
    [CHANGE]: [409, { statusCode: 409, code: 'conflict', field }],
  })
  renderApp('/notifications')
  const dialog = await openDialog()

  save(dialog, NEW, 'a password')

  const message = await within(dialog).findByText(text)
  const input = within(dialog).getByLabelText(
    field === 'email' ? 'New email' : 'Current password',
  )
  expect(input.getAttribute('aria-describedby')).toContain(message.id)
  await waitFor(() => expect(document.activeElement).toBe(input))

  // The answer was about what was sent, not about what is typed now.
  fireEvent.change(input, { target: { value: `x${NEW}` } })
  await waitFor(() => expect(within(dialog).queryByText(text)).toBeNull())
})

test('a 409 without a body is said in the dialog, not a broken page', async () => {
  fakeApi({ 'GET /api/me': [200, unconfirmed], [CHANGE]: [409] })
  renderApp('/notifications')
  const dialog = await openDialog()

  save(dialog, NEW, 'a password')

  expect(
    await within(dialog).findByText('Something went wrong. Try again.'),
  ).toBeTruthy()
})

test('any other failure is said in the dialog', async () => {
  fakeApi({ 'GET /api/me': [200, unconfirmed], [CHANGE]: [429] })
  renderApp('/notifications')
  const dialog = await openDialog()

  save(dialog, NEW, 'a password')

  expect(
    await within(dialog).findByText('Too many attempts. Try again later.'),
  ).toBeTruthy()
})

test('an invalid form is not sent', async () => {
  const api = fakeApi({ 'GET /api/me': [200, unconfirmed] })
  renderApp('/notifications')
  const dialog = await openDialog()

  save(dialog, 'not an email', '')

  expect(await within(dialog).findByText('Enter a valid email')).toBeTruthy()
  expect(within(dialog).getByText('Required')).toBeTruthy()
  expect(api.calls.some((c) => c.route === CHANGE)).toBe(false)
})

test('a changed address closes the dialog and replaces the old one, «Sent» too', async () => {
  const api = fakeApi({
    'GET /api/me': [200, unconfirmed],
    [RESEND]: [204],
    [CHANGE]: [204],
  })
  renderApp('/notifications')
  fireEvent.click(
    within(await banner()).getByRole('button', {
      name: 'Send the letter again',
    }),
  )
  await within(await banner()).findByText('Sent')
  const dialog = await openDialog()
  api.set('GET /api/me', [
    200,
    { ...unconfirmed, user: { ...account.user, email: NEW } },
  ])

  save(dialog, NEW, 'a password')

  expect(
    await screen.findByText(`Confirm ${NEW} to get notifications by email`),
  ).toBeTruthy()
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  const box = await banner()
  expect(within(box).queryByText('Sent')).toBeNull()
  expect(
    within(box).getByRole<HTMLButtonElement>('button', {
      name: 'Send the letter again',
    }).disabled,
  ).toBe(false)
  expect(api.calls).toContainEqual({
    route: CHANGE,
    body: { email: NEW, password: 'a password' },
  })
  expect(hasUnsavedInput()).toBe(false)
  const done = within(box).getByText(
    `Address changed, sending a letter to ${NEW}`,
  )
  await waitFor(() => expect(document.activeElement).toBe(done))
})

test('saving the same address claims no change', async () => {
  fakeApi({ 'GET /api/me': [200, unconfirmed], [CHANGE]: [204] })
  renderApp('/notifications')
  const dialog = await openDialog()

  save(dialog, 'Anna@Example.com', 'a password')

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.queryByText(/Address changed/)).toBeNull()
})

test('the dialog stays while the change is on its way', async () => {
  const later = deferredAnswer()
  const api = fakeApi({
    'GET /api/me': [200, unconfirmed],
    [CHANGE]: later.answer,
  })
  renderApp('/notifications')
  const dialog = await openDialog()
  save(dialog, NEW, 'a password')
  const cancel = within(dialog).getByRole<HTMLButtonElement>('button', {
    name: 'Cancel',
  })
  await waitFor(() => expect(cancel.disabled).toBe(true))

  fireEvent.keyDown(dialog, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeTruthy()

  api.set('GET /api/me', [
    200,
    { ...unconfirmed, user: { ...account.user, email: NEW } },
  ])
  later.send([204])
  expect(await screen.findByText(/Address changed/)).toBeTruthy()
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

test('the new address is named even when /me cannot be read after the change', async () => {
  const api = fakeApi({
    'GET /api/me': [200, unconfirmed],
    [CHANGE]: [204],
  })
  renderApp('/notifications')
  const dialog = await openDialog()
  api.set('GET /api/me', [500])

  save(dialog, NEW, 'a password')

  expect(
    await screen.findByText(`Address changed, sending a letter to ${NEW}`),
  ).toBeTruthy()
})
