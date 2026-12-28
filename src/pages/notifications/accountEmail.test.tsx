// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const NEW = 'anna@new.example.com'
const off = {
  email: false,
  available: { telegram: false, push: false, email: false },
  pushKey: null,
  telegram: false,
  push: [],
}

// A master with no email channel: the address is still how they sign in.
function page(confirmEmail = false) {
  return fakeApi({
    'GET /api/me': [
      200,
      {
        ...account,
        confirmEmail,
        businesses: [{ ...account.businesses[0], role: 'MASTER' }],
      },
    ],
    'GET /api/me/notifications': [200, off],
    [`GET /api/businesses/${account.businesses[0].id}/me/notifications`]: [
      200,
      { allOnline: null },
    ],
    'PUT /api/me/email': [204],
  })
}

const section = () => screen.findByRole('region', { name: 'Account email' })

test('a confirmed address is shown and can be changed', async () => {
  const api = page()
  renderApp('/notifications')
  const box = within(await section())
  expect(box.getByText('anna@example.com')).toBeTruthy()

  fireEvent.click(box.getByRole('button', { name: 'Change the address' }))
  const dialog = within(await screen.findByRole('dialog'))
  fireEvent.change(dialog.getByLabelText('New email'), {
    target: { value: NEW },
  })
  fireEvent.change(dialog.getByLabelText('Current password'), {
    target: { value: 'a password' },
  })
  api.set('GET /api/me', [
    200,
    {
      ...account,
      confirmEmail: true,
      user: { ...account.user, email: NEW },
    },
  ])
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))

  const done = await box.findByText(
    `Address changed, sending a letter to ${NEW}`,
  )
  await waitFor(() => expect(document.activeElement).toBe(done))
  expect(box.getByText(NEW)).toBeTruthy()
  // Unconfirmed now: the banner asks for it, as for any new address.
  expect(
    await screen.findByRole('region', { name: 'Email confirmation' }),
  ).toBeTruthy()
})
