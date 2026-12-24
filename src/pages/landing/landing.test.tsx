// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import i18n from '@/i18n'
import { meQueryKey } from '@/auth/session'
import { account, deferredAnswer, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('en')
})

test('a guest sees the landing with create-account CTAs and a sign-in link', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/')

  expect(
    await screen.findByRole('heading', {
      name: 'Online booking for your business',
    }),
  ).toBeTruthy()
  const ctaLinks = await screen.findAllByRole('link', {
    name: 'Create a free account',
  })
  expect(ctaLinks.length).toBeGreaterThan(0)
  expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy()
})

test('a signed-in owner on the landing sees open-cabinet CTAs, no sign-in link', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  renderApp('/')

  const ctaLinks = await screen.findAllByRole('link', {
    name: 'Open the cabinet',
  })
  expect(ctaLinks.length).toBeGreaterThan(0)
  expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
})

test('the landing does not redirect a guest to sign in', async () => {
  fakeApi({ 'GET /api/me': [401] })
  const { router } = renderApp('/')

  expect(
    await screen.findByRole('heading', {
      name: 'Online booking for your business',
    }),
  ).toBeTruthy()
  expect(router.state.location.pathname).toBe('/')
})

test('/ru shows the landing in Russian', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/ru')

  expect(
    await screen.findByRole('heading', {
      name: 'Онлайн-запись для вашего бизнеса',
    }),
  ).toBeTruthy()
})

test('pricing section shows three plans with yearly prices by default', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/')

  expect(
    await screen.findByRole('heading', { name: 'Simple pricing' }),
  ).toBeTruthy()
  expect(screen.getByText('$1,200')).toBeTruthy()
  expect(screen.getByText('$400')).toBeTruthy()
  expect(screen.getByText('$100')).toBeTruthy()
})

test('pricing interval toggle switches to monthly prices', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/')

  await screen.findByRole('heading', { name: 'Simple pricing' })
  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))

  expect(screen.getByText('$120')).toBeTruthy()
  expect(screen.getByText('$40')).toBeTruthy()
  expect(screen.getByText('$10')).toBeTruthy()
})

test('/ru is Russian all over: text, footer, <html lang>, whatever the browser speaks', async () => {
  fakeApi({ 'GET /api/me': [401] })
  renderApp('/ru')

  await screen.findByRole('heading', {
    name: 'Онлайн-запись для вашего бизнеса',
  })
  expect(document.documentElement.lang).toBe('ru')
  expect(screen.getByRole('button', { name: 'Язык: Русский' })).toBeTruthy()
})

test('the language switch on the landing moves between / and /ru', async () => {
  fakeApi({ 'GET /api/me': [401], 'PUT /api/locale': [204] })
  const { router } = renderApp('/')
  await screen.findByRole('heading', {
    name: 'Online booking for your business',
  })

  fireEvent.click(screen.getByRole('button', { name: 'Language: English' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Русский' }))

  await screen.findByRole('heading', {
    name: 'Онлайн-запись для вашего бизнеса',
  })
  expect(router.state.location.pathname).toBe('/ru')
  expect(document.documentElement.lang).toBe('ru')
})

test("the account's language does not override the landing's address", async () => {
  fakeApi({
    'GET /api/me': [
      200,
      { ...account, user: { ...account.user, locale: 'ru' } },
    ],
  })
  renderApp('/')

  await screen.findByRole('heading', {
    name: 'Online booking for your business',
  })
  await screen.findAllByRole('link', { name: 'Open the cabinet' })
  expect(document.documentElement.lang).toBe('en')
})

test('a session ending in another tab leaves the landing in place as a guest view', async () => {
  fakeApi({ 'GET /api/me': [200, account] })
  const { router, queryClient } = renderApp('/')
  await screen.findAllByRole('link', { name: 'Open the cabinet' })

  fakeApi({ 'GET /api/me': [401] })
  await queryClient.refetchQueries({ queryKey: meQueryKey() })

  expect(router.state.location.pathname).toBe('/')
  await waitFor(() =>
    expect(
      screen.getAllByRole('link', { name: 'Create a free account' }).length,
    ).toBeGreaterThan(0),
  )
})

test('a failing /me does not keep the guest waiting through retries', async () => {
  const api = fakeApi({ 'GET /api/me': [502] })
  renderApp('/')

  expect(
    (await screen.findAllByRole('link', { name: 'Create a free account' }))
      .length,
  ).toBeGreaterThan(0)
  expect(api.calls.filter((c) => c.route === 'GET /api/me')).toHaveLength(1)
})

test('pricing buttons wait for /me too, instead of offering sign-up to an owner', async () => {
  const later = deferredAnswer()
  fakeApi({ 'GET /api/me': later.answer })
  renderApp('/')
  await screen.findByRole('heading', { name: 'Simple pricing' })

  expect(
    screen.queryByRole('link', { name: 'Create a free account' }),
  ).toBeNull()
})

test('the owner entering the cabinet right after choosing a language keeps the choice', async () => {
  const locale = deferredAnswer()
  fakeApi({
    'GET /api/me': [200, account],
    'PUT /api/locale': locale.answer,
  })
  const { router } = renderApp('/')
  await screen.findAllByRole('link', { name: 'Open the cabinet' })

  fireEvent.click(screen.getByRole('button', { name: 'Language: English' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Русский' }))
  await router.navigate({ to: '/today' })

  await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
  expect(i18n.language).toBe('ru')
  locale.send([204])
})
