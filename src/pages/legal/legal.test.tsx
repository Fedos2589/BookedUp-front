import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import i18n from '@/i18n'
import { fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('en')
})

// The footer links the same documents: these are the ones in the text.
const textLink = async (name: string) =>
  within(await screen.findByRole('article')).getByRole('link', { name })

const guest = () => fakeApi({ 'GET /api/me': [401, {}] })

test('a guest reads the Terms with the date they took effect', async () => {
  guest()
  renderApp('/legal/terms')

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Terms of Service' }),
  ).toBeTruthy()
  expect(screen.getByText('Effective December 22, 2026')).toBeTruthy()
  expect(screen.getAllByRole('heading', { level: 2 })).not.toHaveLength(0)
  expect(screen.queryByText(/in English/)).toBeNull()
})

test('an unknown document lists the five that exist', async () => {
  guest()
  renderApp('/legal/nope')

  expect(
    await screen.findByRole('heading', { name: 'No such document' }),
  ).toBeTruthy()
  expect(
    screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
      .filter((href) => href?.startsWith('/legal/')),
  ).toEqual([
    '/legal/terms',
    '/legal/privacy',
    '/legal/refunds',
    '/legal/dpa',
    '/legal/subprocessors',
  ])
})

test('in Russian the page says the documents are in English', async () => {
  guest()
  await i18n.changeLanguage('ru')
  renderApp('/legal/refunds')

  expect(
    await screen.findByText('Документы действуют на английском языке'),
  ).toBeTruthy()
})

test('a link in the text opens the document inside the app', async () => {
  guest()
  const { router } = renderApp('/legal/terms')

  const link = await textLink('Refund Policy')
  expect(fireEvent.click(link)).toBe(false)

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Refund Policy' }),
  ).toBeTruthy()
  expect(router.state.location.pathname).toBe('/legal/refunds')
  expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy()
})

test('a click that opens a new tab is left to the browser', async () => {
  guest()
  renderApp('/legal/terms')

  const link = await textLink('Refund Policy')

  expect(fireEvent.click(link, { ctrlKey: true })).toBe(true)
  expect(fireEvent.click(link, { metaKey: true })).toBe(true)
})
