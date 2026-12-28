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
    'POST /api/me/email/verification': [204],
  })
}

const section = () => screen.findByRole('region', { name: 'Account email' })
const banner = () => screen.findByRole('region', { name: 'Email confirmation' })

// What GET /me answers once the address is `email`.
const meWith = (email: string, confirmEmail = true) => ({
  ...account,
  confirmEmail,
  user: { ...account.user, email },
})

// Changes the address through the button of the banner or of the block.
async function changeIn(
  region: HTMLElement,
  email: string,
  api: ReturnType<typeof fakeApi>,
  me: [number, unknown?] = [200, meWith(email)],
) {
  fireEvent.click(
    within(region).getByRole('button', { name: 'Change the address' }),
  )
  const dialog = within(await screen.findByRole('dialog'))
  fireEvent.change(dialog.getByLabelText('New email'), {
    target: { value: email },
  })
  fireEvent.change(dialog.getByLabelText('Current password'), {
    target: { value: 'a password' },
  })
  api.set('GET /api/me', me)
  fireEvent.click(dialog.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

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

test('a change in the block drops the banner’s «Sent» about the old address', async () => {
  const api = page(true)
  renderApp('/notifications')
  const top = await banner()
  fireEvent.click(
    within(top).getByRole('button', { name: 'Send the letter again' }),
  )
  await within(top).findByText('Sent')

  await changeIn(await section(), NEW, api)

  expect(within(top).queryByText('Sent')).toBeNull()
  expect(
    within(top).getByRole<HTMLButtonElement>('button', {
      name: 'Send the letter again',
    }).disabled,
  ).toBe(false)
})

test('only the latest change is announced', async () => {
  const api = page(true)
  renderApp('/notifications')
  await changeIn(await banner(), 'first@example.com', api)
  await screen.findByText(/sending a letter to first@example.com/)

  await changeIn(await section(), NEW, api)

  await screen.findByText(`Address changed, sending a letter to ${NEW}`)
  expect(screen.getAllByText(/Address changed/)).toHaveLength(1)
})

test('no letter is promised when /me asks for no confirmation', async () => {
  const api = page()
  renderApp('/notifications')

  await changeIn(await section(), NEW, api, [200, meWith(NEW, false)])

  expect(await screen.findByText('Address changed')).toBeTruthy()
  expect(screen.queryByText(/sending a letter/)).toBeNull()
})

test('the block names the new address even when /me cannot be read', async () => {
  const api = page()
  renderApp('/notifications')
  const box = await section()

  await changeIn(box, NEW, api, [500])

  expect(await within(box).findByText(NEW)).toBeTruthy()
  expect(within(box).queryByText(account.user.email)).toBeNull()
})
