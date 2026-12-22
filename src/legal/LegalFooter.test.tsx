// @vitest-environment happy-dom
import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const LINKS = [
  '/legal/terms',
  '/legal/privacy',
  '/legal/refunds',
  '/legal/dpa',
  '/legal/subprocessors',
]

const hrefsIn = (element: HTMLElement) =>
  within(element)
    .getAllByRole('link')
    .map((link) => link.getAttribute('href'))

const expectSeller = (footer: HTMLElement) => {
  expect(footer.textContent).toContain('Individual Entrepreneur Fedor Gromov')
  expect(footer.textContent).toContain('ID 345653312')
  expect(footer.textContent).toContain('Batumi, Georgia')
  expect(hrefsIn(footer)).toEqual(
    expect.arrayContaining([...LINKS, 'mailto:support@bookedup.live']),
  )
}

test('the sign-in screen names the seller and links the documents', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/sign-in')

  expectSeller(await screen.findByRole('contentinfo'))
  expect(screen.queryByText(/on its behalf/)).toBeNull()
})

test('a booking page also says whose bookings these are', async () => {
  fakeApi({
    'GET /api/public/businesses/judo': [
      200,
      { name: 'Judo Kids', slug: 'judo', clientSignIn: false, masters: [] },
    ],
  })
  renderApp('/book/judo')

  expect(
    await screen.findByText(
      'Bookings are handled by Judo Kids; BookedUp processes the data on its behalf.',
    ),
  ).toBeTruthy()
  const footer = screen.getByRole('contentinfo')
  expectSeller(footer)
  expect(hrefsIn(footer).filter((href) => href === '/legal/privacy')).toEqual([
    '/legal/privacy',
    '/legal/privacy',
  ])
})

test('an address with no business still names the seller', async () => {
  fakeApi({ 'GET /api/public/businesses/nope': [404] })
  renderApp('/book/nope')

  await screen.findByRole('heading', { level: 1 })
  expectSeller(screen.getByRole('contentinfo'))
})

test('a legal page carries the footer', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/legal/terms')

  expectSeller(await screen.findByRole('contentinfo'))
})

// The same tab would unmount the booking page, and «You are booked» with it.
test('the footer opens the documents in a new tab', async () => {
  fakeApi({
    'GET /api/public/businesses/judo': [
      200,
      { name: 'Judo Kids', slug: 'judo', clientSignIn: false, masters: [] },
    ],
  })
  renderApp('/book/judo')

  const footer = await screen.findByRole('contentinfo')
  await screen.findByText(/on its behalf/)
  const documents = within(footer)
    .getAllByRole('link')
    .filter((link) => link.getAttribute('href')?.startsWith('/legal/'))
  expect(documents).toHaveLength(LINKS.length + 1)
  for (const link of documents) {
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener')
  }
})
