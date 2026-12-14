// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { account, deferredAnswer, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(cleanup)

const CONTACTS = `PUT /api/businesses/${account.businesses[0].id}/contacts`
const withContacts = (contacts: object) => ({
  ...account,
  businesses: [{ ...account.businesses[0], ...contacts }],
})
const heading = { name: 'Contacts for clients' }
const typeInto = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const save = () =>
  fireEvent.click(
    within(screen.getByRole('form', heading)).getByRole('button', {
      name: 'Save',
    }),
  )
const bodyOf = (api: ReturnType<typeof fakeApi>) =>
  api.calls.find((c) => c.route === CONTACTS)?.body

test('the saved phone and Telegram show in the fields', async () => {
  fakeApi({
    'GET /api/me': [
      200,
      withContacts({ phone: '+79123456789', telegram: 'name_1' }),
    ],
  })
  renderApp('/settings')
  await screen.findByRole('heading', heading)

  expect((screen.getByLabelText('Telegram') as HTMLInputElement).value).toBe(
    '@name_1',
  )
  expect((screen.getByLabelText('Phone') as HTMLInputElement).value).toMatch(
    /912/,
  )
})

test('saving sends the phone as E.164 and a pasted link as the bare username', async () => {
  const api = fakeApi({
    'GET /api/me': [200, withContacts({ phone: null, telegram: null })],
    [CONTACTS]: [200, {}],
  })
  renderApp('/settings')
  await screen.findByRole('heading', heading)

  typeInto('Phone', '+66 81 234 5678')
  typeInto('Telegram', 'https://t.me/name_1')
  save()

  await waitFor(() =>
    expect(bodyOf(api)).toEqual({ phone: '+66812345678', telegram: 'name_1' }),
  )
  await screen.findAllByText('Saved')
})

test('clearing the fields sends null', async () => {
  const api = fakeApi({
    'GET /api/me': [
      200,
      withContacts({ phone: '+79123456789', telegram: 'name_1' }),
    ],
    [CONTACTS]: [200, {}],
  })
  renderApp('/settings')
  await screen.findByRole('heading', heading)

  typeInto('Phone', '')
  typeInto('Telegram', '')
  save()

  await waitFor(() =>
    expect(bodyOf(api)).toEqual({ phone: null, telegram: null }),
  )
})

test('an invalid username shows the error and sends nothing', async () => {
  const api = fakeApi({
    'GET /api/me': [200, withContacts({ phone: null, telegram: null })],
    [CONTACTS]: [200, {}],
  })
  renderApp('/settings')
  await screen.findByRole('heading', heading)

  typeInto('Telegram', '@ab')
  save()

  expect(
    await screen.findByText('Latin letters, digits and _, 5–32 characters'),
  ).toBeTruthy()
  expect(bodyOf(api)).toBeUndefined()
})

test('a failed save says so', async () => {
  fakeApi({
    'GET /api/me': [200, withContacts({ phone: null, telegram: null })],
    [CONTACTS]: [500],
  })
  renderApp('/settings')
  await screen.findByRole('heading', heading)

  typeInto('Telegram', 'name_1')
  save()

  await screen.findAllByText(/^Couldn.t/)
})

test('what is typed while the save is on its way is kept, not reset', async () => {
  const later = deferredAnswer()
  const api = fakeApi({
    'GET /api/me': [200, withContacts({ phone: null, telegram: null })],
    [CONTACTS]: later.answer,
  })
  renderApp('/settings')
  await screen.findByRole('heading', heading)

  typeInto('Telegram', 'name_1')
  save()
  typeInto('Phone', '+66 81 234 5678')
  await waitFor(() => expect(bodyOf(api)).toBeDefined())
  later.send([
    200,
    { ...account.businesses[0], phone: null, telegram: 'name_1' },
  ])

  // The save is answered and /me asked again: only then is a reset possible.
  await waitFor(() =>
    expect(api.calls.filter((c) => c.route === 'GET /api/me').length).toBe(2),
  )
  expect((screen.getByLabelText('Phone') as HTMLInputElement).value).toMatch(
    /81/,
  )
  expect(
    within(screen.getByRole('form', heading))
      .getByRole('button', { name: 'Save' })
      .hasAttribute('disabled'),
  ).toBe(false)
})

test('a newer saved value from /me replaces the untouched form', async () => {
  const api = fakeApi({
    'GET /api/me': [200, withContacts({ phone: null, telegram: null })],
  })
  const { queryClient } = renderApp('/settings')
  await screen.findByRole('heading', heading)

  api.set('GET /api/me', [
    200,
    withContacts({ phone: null, telegram: 'new_1' }),
  ])
  await queryClient.invalidateQueries()

  await waitFor(() =>
    expect((screen.getByLabelText('Telegram') as HTMLInputElement).value).toBe(
      '@new_1',
    ),
  )
})

test('a newer saved value does not replace what the owner is typing', async () => {
  const api = fakeApi({
    'GET /api/me': [200, withContacts({ phone: null, telegram: null })],
  })
  const { queryClient } = renderApp('/settings')
  await screen.findByRole('heading', heading)

  typeInto('Telegram', 'mine_1')
  api.set('GET /api/me', [
    200,
    withContacts({ phone: null, telegram: 'new_1' }),
  ])
  await queryClient.invalidateQueries()

  await waitFor(() =>
    expect(api.calls.filter((c) => c.route === 'GET /api/me').length).toBe(2),
  )
  expect((screen.getByLabelText('Telegram') as HTMLInputElement).value).toBe(
    'mine_1',
  )
})

test('a half-typed phone puts the focus on the phone field', async () => {
  fakeApi({
    'GET /api/me': [200, withContacts({ phone: null, telegram: null })],
  })
  renderApp('/settings')
  await screen.findByRole('heading', heading)

  typeInto('Phone', '912')
  save()

  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByLabelText('Phone')),
  )
})
