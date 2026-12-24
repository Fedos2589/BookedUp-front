// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'
import { ConfirmPhone } from './ConfirmPhone'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const BUSINESS = 'GET /api/public/businesses/judo'
const business = {
  name: 'Judo Kids',
  slug: 'judo',
  timeZone: 'Europe/Berlin',
  channels: { telegram: false, whatsapp: false, push: false, email: false },
  pushKey: null,
  maxDaysAhead: 13,
  clientSignIn: false,
  bookingOpen: true,
  phone: null,
  telegramUsername: null,
  masters: [],
}

async function offScreen(contacts: object) {
  fakeApi({ [BUSINESS]: [200, { ...business, ...contacts }] })
  renderApp('/book/judo')
  await screen.findByText("Online booking isn't available")
}

test('with a phone only: a call link and no Telegram', async () => {
  await offScreen({ phone: '+79123456789' })

  const call = screen.getByRole('link', { name: 'Call +7 912 345 67 89' })
  expect(call.getAttribute('href')).toBe('tel:+79123456789')
  expect(screen.queryByRole('link', { name: /Telegram/ })).toBeNull()
  expect(screen.getByText('Call or message the business to book.')).toBeTruthy()
})

test('with a Telegram only: a link to the chat and no call', async () => {
  await offScreen({ telegramUsername: 'name_1' })

  const write = screen.getByRole('link', { name: 'Message on Telegram' })
  expect(write.getAttribute('href')).toBe('https://t.me/name_1')
  expect(write.getAttribute('target')).toBe('_blank')
  expect(write.getAttribute('rel')).toContain('noopener')
  expect(screen.queryByRole('link', { name: /Call/ })).toBeNull()
})

test('with both: both links', async () => {
  await offScreen({ phone: '+79123456789', telegramUsername: 'name_1' })

  expect(screen.getByRole('link', { name: /^Call/ })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Message on Telegram' })).toBeTruthy()
})

test('with none: no links, the text as before', async () => {
  await offScreen({})

  // The footer's links are not the business's contacts.
  expect(within(screen.getByRole('main')).queryByRole('link')).toBeNull()
  expect(screen.getByText('Call the business to book.')).toBeTruthy()
})

function showConfirm(contacts?: object) {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ConfirmPhone
        onConfirmed={async () => true}
        contacts={contacts as never}
      />
    </QueryClientProvider>,
  )
}

test('when Telegram turns off under the client, the alert offers the contacts', async () => {
  fakeApi({
    'POST /api/public/client-login': [404, { code: 'channelOff' }],
  })
  showConfirm({ phone: '+79123456789', telegramUsername: 'name_1' })

  await screen.findByText(/call or message the business/)
  expect(screen.getByRole('link', { name: /^Call/ })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Message on Telegram' })).toBeTruthy()
})
