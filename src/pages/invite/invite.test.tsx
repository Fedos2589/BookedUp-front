// @vitest-environment happy-dom
import { focusManager, onlineManager } from '@tanstack/react-query'
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { TERMS_VERSION } from '@/legal/documents'
import { account, deferredAnswer, fakeApi } from '@/test/fakeApi'
import i18n from '@/i18n'
import { renderApp } from '@/test/renderApp'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  focusManager.setFocused(undefined)
  onlineManager.setOnline(true)
})

const TOKEN = 'tok_EN-abc123'
const PREVIEW = `GET /api/invitations/${TOKEN}`
const preview = { businessName: 'Judo Kids', role: 'MASTER', invitedBy: 'Anna' }

// Someone with no business yet: they come to the page to join one.
const boris = {
  user: {
    id: '00000000-0000-4000-8000-000000000009',
    email: 'boris@example.com',
    name: 'Boris',
  },
  businesses: [],
}
const borisInJudoKids = {
  ...boris,
  businesses: [{ ...account.businesses[0], role: 'MASTER' }],
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label, { exact: true }), {
    target: { value },
  })
}

test('a guest sees who invites them, where and as whom', async () => {
  fakeApi({ 'GET /api/me': [401], [PREVIEW]: [200, preview] })
  renderApp(`/invite/${TOKEN}`)

  expect(
    await screen.findByRole('heading', { name: 'Join Judo Kids' }),
  ).toBeTruthy()
  expect(screen.getByText('Anna invites you as a master')).toBeTruthy()
})

// Both ways the app asks GET /me again on its own: the window comes back, the
// network comes back. A guest has no answer yet, so the query goes pending.
const comingBack = {
  'the window comes back into focus': () => {
    focusManager.setFocused(false)
    focusManager.setFocused(true)
  },
  'the network comes back': () => {
    onlineManager.setOnline(false)
    onlineManager.setOnline(true)
  },
}

test.each(Object.entries(comingBack))(
  'a guest keeps what they typed when %s',
  async (_, comeBack) => {
    // The second GET /me answers only when the test says so: the query is pending.
    const again = deferredAnswer()
    let meCalls = 0
    fakeApi({
      'GET /api/me': () => (meCalls++ ? again.answer() : [401]),
      [PREVIEW]: [200, preview],
    })
    renderApp(`/invite/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Join Judo Kids' })
    fill('Your name', 'Anna Smith')

    act(comeBack)

    await waitFor(() => expect(meCalls).toBe(2))
    expect(
      (screen.getByLabelText('Your name', { exact: true }) as HTMLInputElement)
        .value,
    ).toBe('Anna Smith')
  },
)

test('a guest who signed in elsewhere is offered to join when they come back', async () => {
  const api = fakeApi({ 'GET /api/me': [401], [PREVIEW]: [200, preview] })
  renderApp(`/invite/${TOKEN}`)
  await screen.findByRole('heading', { name: 'Join Judo Kids' })

  api.set('GET /api/me', [200, boris])
  act(() => {
    focusManager.setFocused(false)
    focusManager.setFocused(true)
  })

  expect(await screen.findByRole('button', { name: 'Join' })).toBeTruthy()
})

test('without an inviter the page still says the role', async () => {
  fakeApi({
    'GET /api/me': [401],
    [PREVIEW]: [200, { ...preview, invitedBy: null }],
  })
  renderApp(`/invite/${TOKEN}`)

  expect(await screen.findByText("You're invited as a master")).toBeTruthy()
})

test('a guest signs up through the link and lands in the business', async () => {
  const api = fakeApi({
    'GET /api/me': [401],
    [PREVIEW]: [200, preview],
    [`POST /api/invitations/${TOKEN}/sign-up`]: () => {
      api.set('GET /api/me', [200, borisInJudoKids])
      return [
        201,
        { user: boris.user, business: borisInJudoKids.businesses[0] },
      ]
    },
  })
  const { router } = renderApp(`/invite/${TOKEN}`)
  await screen.findByRole('heading', { name: 'Join Judo Kids' })

  fill('Your name', 'Boris')
  fill('Email', 'boris@example.com')
  fill('Password', 'long enough pass')
  fireEvent.click(
    screen.getByRole('button', { name: 'Create account and join' }),
  )

  expect(await screen.findByRole('heading', { name: /^Today, / })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/today')
  expect(api.calls).toContainEqual({
    route: `POST /api/invitations/${TOKEN}/sign-up`,
    body: {
      name: 'Boris',
      email: 'boris@example.com',
      password: 'long enough pass',
      locale: 'en',
      termsVersion: TERMS_VERSION,
    },
  })
})

test('a guest who joins on the Russian page asks for a Russian account', async () => {
  await i18n.changeLanguage('ru')
  try {
    const api = fakeApi({
      'GET /api/me': [401],
      [PREVIEW]: [200, preview],
      [`POST /api/invitations/${TOKEN}/sign-up`]: () => {
        api.set('GET /api/me', [200, borisInJudoKids])
        return [
          201,
          { user: boris.user, business: borisInJudoKids.businesses[0] },
        ]
      },
    })
    renderApp(`/invite/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Вступить в «Judo Kids»' })
    fill('Ваше имя', 'Борис')
    fill('Email', 'boris@example.com')
    fill('Пароль', 'long enough pass')
    fireEvent.click(
      screen.getByRole('button', { name: 'Создать аккаунт и вступить' }),
    )

    await waitFor(() =>
      expect(
        api.calls.some(
          (call) =>
            call.route === `POST /api/invitations/${TOKEN}/sign-up` &&
            (call.body as { locale?: string }).locale === 'ru',
        ),
      ).toBe(true),
    )
  } finally {
    await i18n.changeLanguage('en')
  }
})

test('a short password is caught before any request', async () => {
  const api = fakeApi({ 'GET /api/me': [401], [PREVIEW]: [200, preview] })
  renderApp(`/invite/${TOKEN}`)
  await screen.findByRole('heading', { name: 'Join Judo Kids' })

  fill('Your name', 'Boris')
  fill('Email', 'boris@example.com')
  fill('Password', 'short')
  fireEvent.click(
    screen.getByRole('button', { name: 'Create account and join' }),
  )

  expect(await screen.findByText('At least 8 characters')).toBeTruthy()
  expect(api.calls.map((c) => c.route)).not.toContain(
    `POST /api/invitations/${TOKEN}/sign-up`,
  )
})

test('a registered email is told to sign in, and signing in comes back to the invitation', async () => {
  const api = fakeApi({
    'GET /api/me': [401],
    [PREVIEW]: [200, preview],
    [`POST /api/invitations/${TOKEN}/sign-up`]: [
      409,
      {
        statusCode: 409,
        error: 'Conflict',
        message: 'This email is already registered',
        field: 'email',
      },
    ],
    'POST /api/auth/sign-in': () => {
      api.set('GET /api/me', [200, boris])
      return [200, boris]
    },
  })
  const { router } = renderApp(`/invite/${TOKEN}`)
  await screen.findByRole('heading', { name: 'Join Judo Kids' })

  fill('Your name', 'Boris')
  fill('Email', 'boris@example.com')
  fill('Password', 'long enough pass')
  fireEvent.click(
    screen.getByRole('button', { name: 'Create account and join' }),
  )
  expect(
    await screen.findByText('This email is already registered'),
  ).toBeTruthy()

  fireEvent.click(screen.getByRole('link', { name: 'Sign in' }))
  await screen.findByRole('heading', { name: 'Sign in' })
  fill('Email', 'boris@example.com')
  fill('Password', 'long enough pass')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByRole('button', { name: 'Join' })).toBeTruthy()
  expect(router.state.location.pathname).toBe(`/invite/${TOKEN}`)
})

test('the offered schedule taken meanwhile is said on the form', async () => {
  fakeApi({
    'GET /api/me': [401],
    [PREVIEW]: [200, preview],
    [`POST /api/invitations/${TOKEN}/sign-up`]: [
      409,
      {
        statusCode: 409,
        error: 'Conflict',
        message:
          'The offered schedule is no longer free; ask for a new invitation',
      },
    ],
  })
  renderApp(`/invite/${TOKEN}`)
  await screen.findByRole('heading', { name: 'Join Judo Kids' })

  fill('Your name', 'Boris')
  fill('Email', 'boris@example.com')
  fill('Password', 'long enough pass')
  fireEvent.click(
    screen.getByRole('button', { name: 'Create account and join' }),
  )

  expect(
    await screen.findByText(
      "Couldn't join: you may already be in this team, or the schedule offered to you is taken. Ask for a new invitation.",
    ),
  ).toBeTruthy()
})

test('a signed-in account joins with one button and lands in the business', async () => {
  const api = fakeApi({
    'GET /api/me': [200, boris],
    [PREVIEW]: [200, preview],
    [`POST /api/invitations/${TOKEN}/accept`]: () => {
      api.set('GET /api/me', [200, borisInJudoKids])
      return [200, borisInJudoKids.businesses[0]]
    },
  })
  const { router } = renderApp(`/invite/${TOKEN}`)

  expect(await screen.findByText('Signed in as boris@example.com')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Join' }))

  expect(await screen.findByRole('heading', { name: /^Today, / })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/today')
  expect(api.calls.map((c) => c.route)).toContain(
    `POST /api/invitations/${TOKEN}/accept`,
  )
})

test('joining a team the account is already in is reported', async () => {
  fakeApi({
    'GET /api/me': [200, account],
    [PREVIEW]: [200, preview],
    [`POST /api/invitations/${TOKEN}/accept`]: [
      409,
      {
        statusCode: 409,
        error: 'Conflict',
        message: 'Already a member of this business',
      },
    ],
  })
  renderApp(`/invite/${TOKEN}`)

  fireEvent.click(await screen.findByRole('button', { name: 'Join' }))

  expect(
    await screen.findByText(
      "Couldn't join: you may already be in this team, or the schedule offered to you is taken. Ask for a new invitation.",
    ),
  ).toBeTruthy()
})

test('a signed-in account can sign out and join as someone else', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
    [PREVIEW]: [200, preview],
    'POST /api/auth/sign-out': () => {
      api.set('GET /api/me', [401])
      return [204]
    },
  })
  const { router } = renderApp(`/invite/${TOKEN}`)

  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

  expect(
    await screen.findByRole('button', { name: 'Create account and join' }),
  ).toBeTruthy()
  expect(router.state.location.pathname).toBe(`/invite/${TOKEN}`)
})

test('a used, revoked or expired link says it no longer works', async () => {
  fakeApi({ 'GET /api/me': [401], [PREVIEW]: [404] })
  renderApp(`/invite/${TOKEN}`)

  expect(
    await screen.findByRole('heading', {
      name: 'This invitation no longer works',
    }),
  ).toBeTruthy()
  expect(
    screen.queryByRole('button', { name: 'Create account and join' }),
  ).toBeNull()
})

test('a dead link leads a guest to sign in', async () => {
  fakeApi({ 'GET /api/me': [401], [PREVIEW]: [404] })
  renderApp(`/invite/${TOKEN}`)

  expect(await screen.findByRole('link', { name: 'Sign in' })).toBeTruthy()
})

test('a dead link leads someone signed in to the cabinet', async () => {
  fakeApi({ 'GET /api/me': [200, account], [PREVIEW]: [404] })
  renderApp(`/invite/${TOKEN}`)

  expect(
    await screen.findByRole('link', { name: 'Open the cabinet' }),
  ).toBeTruthy()
})

test('the password field says the minimum from the start', async () => {
  fakeApi({ 'GET /api/me': [401], [PREVIEW]: [200, preview] })
  renderApp(`/invite/${TOKEN}`)
  await screen.findByRole('heading', { name: 'Join Judo Kids' })

  expect(screen.getByText('At least 8 characters')).toBeTruthy()
})

test('a failed preview offers to try again', async () => {
  const api = fakeApi({ 'GET /api/me': [401], [PREVIEW]: [500] })
  renderApp(`/invite/${TOKEN}`)

  const retry = await screen.findByRole('button', { name: 'Try again' })
  api.set(PREVIEW, [200, preview])
  fireEvent.click(retry)

  expect(
    await screen.findByRole('heading', { name: 'Join Judo Kids' }),
  ).toBeTruthy()
})

test('sign in returns only to an invitation, not to any address it is given', async () => {
  const api = fakeApi({
    'GET /api/me': [401],
    'POST /api/auth/sign-in': () => {
      api.set('GET /api/me', [200, account])
      return [200, account]
    },
  })
  const { router } = renderApp('/sign-in?invitation=%2F%2Fevil.example')
  await screen.findByRole('heading', { name: 'Sign in' })

  fill('Email', 'anna@example.com')
  fill('Password', 'correct horse')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByRole('heading', { name: /^Today, / })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/today')
})

test('someone already signed in opening sign in for an invitation goes to it', async () => {
  fakeApi({ 'GET /api/me': [200, boris], [PREVIEW]: [200, preview] })
  const { router } = renderApp(`/sign-in?invitation=${TOKEN}`)

  expect(await screen.findByRole('button', { name: 'Join' })).toBeTruthy()
  expect(router.state.location.pathname).toBe(`/invite/${TOKEN}`)
})

// Review of #8 — finding 1: the generated client puts the token into the URL
// unencoded, so a token out of the back's shape must never reach it.
test.each([
  ['a path in it', '..%2Fbusinesses%2Fx'],
  ['longer than the back takes', 'a'.repeat(70)],
])('a token with %s is a dead link, asked nowhere', async (_, token) => {
  const api = fakeApi({ 'GET /api/me': [401] })
  renderApp(`/invite/${token}`)

  expect(
    await screen.findByRole('heading', {
      name: 'This invitation no longer works',
    }),
  ).toBeTruthy()
  expect(api.calls).toEqual([])
})

test('a 400 on the preview is a dead link too, not a retry that never helps', async () => {
  fakeApi({ 'GET /api/me': [401], [PREVIEW]: [400] })
  renderApp(`/invite/${TOKEN}`)

  expect(
    await screen.findByRole('heading', {
      name: 'This invitation no longer works',
    }),
  ).toBeTruthy()
})

// Finding 2.
test('creating an account from sign in goes back to the invitation', async () => {
  fakeApi({ 'GET /api/me': [401], [PREVIEW]: [200, preview] })
  const { router } = renderApp(`/sign-in?invitation=${TOKEN}`)
  await screen.findByRole('heading', { name: 'Sign in' })

  fireEvent.click(screen.getByRole('link', { name: 'Create an account' }))

  expect(
    await screen.findByRole('button', { name: 'Create account and join' }),
  ).toBeTruthy()
  expect(router.state.location.pathname).toBe(`/invite/${TOKEN}`)
})

// Finding 4: between signing up and the cabinet, the page must not turn into
// the signed-in one with a live «Join» for the invitation just spent.
test('signing up goes to the cabinet without showing «Join» on the way', async () => {
  const api = fakeApi({
    'GET /api/me': [401],
    [PREVIEW]: [200, preview],
    [`POST /api/invitations/${TOKEN}/sign-up`]: () => {
      api.set('GET /api/me', [200, borisInJudoKids])
      return [
        201,
        { user: boris.user, business: borisInJudoKids.businesses[0] },
      ]
    },
  })
  renderApp(`/invite/${TOKEN}`)
  await screen.findByRole('heading', { name: 'Join Judo Kids' })
  let joinShown = false
  const watch = new MutationObserver(() => {
    if (screen.queryByRole('button', { name: 'Join' })) joinShown = true
  })
  watch.observe(document.body, { childList: true, subtree: true })

  fill('Your name', 'Boris')
  fill('Email', 'boris@example.com')
  fill('Password', 'long enough pass')
  fireEvent.click(
    screen.getByRole('button', { name: 'Create account and join' }),
  )
  await screen.findByRole('heading', { name: /^Today, / })
  watch.disconnect()

  expect(joinShown).toBe(false)
})

// Finding 6: the session ended while the page was open.
test('joining after the session ended shows the guest form', async () => {
  const api = fakeApi({
    'GET /api/me': [200, boris],
    [PREVIEW]: [200, preview],
    [`POST /api/invitations/${TOKEN}/accept`]: () => {
      api.set('GET /api/me', [401])
      return [401]
    },
  })
  renderApp(`/invite/${TOKEN}`)

  fireEvent.click(await screen.findByRole('button', { name: 'Join' }))

  expect(
    await screen.findByRole('button', { name: 'Create account and join' }),
  ).toBeTruthy()
})

// Finding 7: the preview belongs to no account; signing out keeps it.
test('signing out does not load the invitation again', async () => {
  const api = fakeApi({
    'GET /api/me': [200, account],
    [PREVIEW]: [200, preview],
    'POST /api/auth/sign-out': () => {
      api.set('GET /api/me', [401])
      return [204]
    },
  })
  renderApp(`/invite/${TOKEN}`)

  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
  await screen.findByRole('button', { name: 'Create account and join' })

  expect(api.calls.filter((c) => c.route === PREVIEW)).toHaveLength(1)
})

// Finding 8: sign in has just cached the account; the page trusts it.
test('back from sign in, the page asks GET /me no more', async () => {
  const api = fakeApi({
    'GET /api/me': [401],
    [PREVIEW]: [200, preview],
    'POST /api/auth/sign-in': [200, boris],
  })
  renderApp(`/sign-in?invitation=${TOKEN}`)
  await screen.findByRole('heading', { name: 'Sign in' })
  const before = api.calls.filter((c) => c.route === 'GET /api/me').length

  fill('Email', 'boris@example.com')
  fill('Password', 'long enough pass')
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByRole('button', { name: 'Join' })

  expect(api.calls.filter((c) => c.route === 'GET /api/me')).toHaveLength(
    before,
  )
})

test('the join form says the sign-up accepts the Terms and the Privacy Policy', async () => {
  fakeApi({ 'GET /api/me': [401], [PREVIEW]: [200, preview] })
  renderApp(`/invite/${TOKEN}`)
  await screen.findByRole('heading', { name: 'Join Judo Kids' })

  const consent = screen.getByText(/By creating an account you agree to the/)
  for (const [name, doc] of [
    ['Terms of Service', 'terms'],
    ['Privacy Policy', 'privacy'],
  ]) {
    const link = within(consent).getByRole('link', {
      name,
    }) as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe(`/legal/${doc}`)
    expect(link.target).toBe('_blank')
  }
})
