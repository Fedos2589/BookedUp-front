import { expect, type Page, test } from '@playwright/test'

import { json, mockMe, type Role } from './support.ts'

// What Paddle's reviewer does: from a public page's footer to each document,
// on a phone. The footer must not push the booking step's button off screen.
test.use({
  locale: 'en-US',
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 844 },
})

const DOCUMENTS = [
  ['Terms of Service', 'terms'],
  ['Privacy Policy', 'privacy'],
  ['Refund Policy', 'refunds'],
  ['Data Processing Agreement', 'dpa'],
  ['Sub-processors', 'subprocessors'],
] as const

const overflow = (page: Page) =>
  page.evaluate('document.documentElement.scrollWidth')

test('a guest opens every document from the sign-in footer', async ({
  page,
  context,
}) => {
  const errors: string[] = []
  context.on('weberror', (error) => errors.push(error.error().message))
  await context.route('**/api/me', (route) => route.fulfill({ status: 401 }))
  await page.goto('/sign-in')

  for (const [name, slug] of DOCUMENTS) {
    // The footer opens a new tab: the sign-in form keeps what was typed.
    const opened = context.waitForEvent('page')
    await page.getByRole('contentinfo').getByRole('link', { name }).click()
    const legal = await opened
    await expect(legal).toHaveURL(new RegExp(`/legal/${slug}$`))
    await expect(
      legal.getByRole('heading', { level: 1, name, exact: true }),
    ).toBeVisible()
    expect(await overflow(legal)).toBe(390)
    await legal.close()
  }
  expect(errors).toEqual([])
})

test('the booking step keeps its button on screen above the footer', async ({
  page,
}) => {
  await page.route('**/api/public/businesses/judo', (route) =>
    route.fulfill(
      json({
        name: 'Judo Kids',
        slug: 'judo',
        timeZone: 'Europe/Berlin',
        maxDaysAhead: 13,
        clientSignIn: true,
        bookingOpen: true,
        masters: [
          {
            id: '00000000-0000-4000-8000-000000000021',
            name: 'Anna',
            scheduleMode: 'HOURS',
          },
        ],
      }),
    ),
  )
  await page.route('**/api/public/client-session', (route) =>
    route.fulfill(json({ phone: null })),
  )
  // Enough free times tomorrow to make the step taller than the screen: only
  // then is the button pinned over the content rather than just lying there.
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
  const times = Array.from({ length: 48 }, (_, index) =>
    new Date(Date.parse(`${tomorrow}T08:00Z`) + index * 600_000).toISOString(),
  )
  await page.route('**/api/public/businesses/judo/slots?*', (route) =>
    route.fulfill(
      json(
        times.map((startsAt) => ({
          staffId: '00000000-0000-4000-8000-000000000021',
          startsAt,
          endsAt: startsAt,
          title: null,
          description: null,
          capacity: 1,
          booked: 0,
          full: false,
          groupId: null,
          oneOffSessionId: null,
        })),
      ),
    ),
  )
  await page.goto('/book/judo')

  await expect(
    page.getByRole('heading', { name: 'When and with whom' }),
  ).toBeVisible()
  await expect(page.getByRole('contentinfo')).toContainText(
    'Bookings are handled by Judo Kids',
  )
  expect(
    await page.evaluate('document.documentElement.scrollHeight'),
  ).toBeGreaterThan(844)
  await expect(page.getByRole('button', { name: 'Continue' })).toBeInViewport({
    ratio: 1,
  })
  expect(await overflow(page)).toBe(390)
})

// An iPhone with the browser bars showing is shorter than the screen.
for (const role of ['OWNER', 'MASTER'] satisfies Role[]) {
  test(`the menu shows «Sign out» without scrolling to ${role}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 664 })
    await page.route(
      (url) => url.pathname.startsWith('/api/'),
      (route) => route.fulfill({ status: 500 }),
    )
    await mockMe(page, role)
    await page.goto('/today')

    await page.getByRole('button', { name: 'Menu' }).click()

    await expect(
      page.getByRole('dialog').getByRole('button', { name: 'Sign out' }),
    ).toBeInViewport({ ratio: 1 })
  })
}

// The consent sentence sits in the pinned bar with the button, so a short
// screen (browser bars showing) never hides it behind the bar.
for (const height of [553, 664]) {
  test(`the sign-up consent is fully on screen with its button at ${height}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height })
    await page.route('**/api/me', (route) => route.fulfill({ status: 401 }))
    await page.goto('/sign-up')
    await page.getByLabel('Your name').fill('Anna')
    await page.getByLabel('Email').fill('anna@example.com')
    await page.getByRole('textbox', { name: 'Password' }).fill('long enough')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(
      page.getByRole('heading', { name: 'Your business' }),
    ).toBeVisible()

    const consent = page.getByText(/By creating an account you agree to the/)
    const button = page.getByRole('button', { name: 'Create account' })
    await expect(consent).toBeInViewport({ ratio: 1 })
    await expect(button).toBeInViewport({ ratio: 1 })
    const [text, submit] = await Promise.all([
      consent.boundingBox(),
      button.boundingBox(),
    ])
    expect(text!.y + text!.height).toBeLessThanOrEqual(submit!.y)
  })
}
