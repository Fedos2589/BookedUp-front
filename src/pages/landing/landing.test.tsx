// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { account, fakeApi } from '@/test/fakeApi'
import { renderApp } from '@/test/renderApp'

afterEach(cleanup)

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
