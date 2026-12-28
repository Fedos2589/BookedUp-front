import { expect, test } from '@playwright/test'

const businessId = '00000000-0000-4000-8000-000000000002'
const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
})

// Where the screenshots go when BILLING_SHOTS is set (docs/plans/assets/...).
const shots = process.env.BILLING_SHOTS

const plans = [
  ['STARTER', 'MONTH', 1, 177],
  ['PRO', 'MONTH', 5, 704],
  ['ADVANCED', 'MONTH', null, 2131],
  ['STARTER', 'YEAR', 1, 2129],
  ['PRO', 'YEAR', 5, 8453],
  ['ADVANCED', 'YEAR', null, 25573],
].map(([plan, interval, staffLimit, baht]) => ({
  plan,
  interval,
  staffLimit,
  baht,
  priceId: `pri_${plan}_${interval}`,
}))

// Paddle.js from its CDN is replaced by a stand-in that answers PricePreview.
const fakePaddle = `
window.PaddleBillingV1 = {
  Initialized: false,
  Environment: { set() {} },
  Initialize() { this.Initialized = true },
  Update() {},
  Checkout: { open() {} },
  PricePreview: async ({ items }) => ({
    data: {
      currencyCode: 'THB',
      details: {
        lineItems: items.map(({ priceId }) => {
          const baht = ${JSON.stringify(
            Object.fromEntries(plans.map((p) => [p.priceId, p.baht])),
          )}[priceId]
          return {
            price: { id: priceId },
            formattedTotals: { total: '฿' + baht.toLocaleString('en-US') + '.00' },
            unitTotals: { total: String(baht * 100) },
          }
        }),
      },
    },
  }),
}
`

const sizes = [
  { name: 'phone', width: 390, height: 844, mobile: true },
  { name: 'desktop', width: 1440, height: 900, mobile: false },
]

for (const size of sizes) {
  test.describe(size.name, () => {
    test.use({
      locale: 'ru-RU',
      isMobile: size.mobile,
      hasTouch: size.mobile,
      viewport: { width: size.width, height: size.height },
    })

    test(`/billing at ${size.width}px: nothing overflows, the actions are reachable`, async ({
      page,
    }) => {
      await page.route('**/api/me', (route) =>
        route.fulfill(
          json({
            user: {
              id: '1',
              email: 'anna@example.com',
              name: 'Anna',
              locale: 'ru',
            },
            confirmEmail: false,
            businesses: [
              {
                id: businessId,
                name: 'Judo Kids',
                slug: 'judo-kids',
                timeZone: 'Asia/Bangkok',
                role: 'OWNER',
              },
            ],
          }),
        ),
      )
      await page.route('**/api/businesses/*/billing', (route) =>
        route.fulfill(
          json({
            state: 'active',
            trialEndsAt: '2027-01-05T10:00:00.000Z',
            staffLimit: 5,
            staffCount: 3,
            everSubscribed: true,
            subscription: {
              plan: 'PRO',
              interval: 'YEAR',
              status: 'ACTIVE',
              currentPeriodEndsAt: '2027-12-24T10:00:00.000Z',
              cancelAt: null,
            },
            plans,
            paddle: { environment: 'sandbox', clientToken: 'test_abc' },
          }),
        ),
      )
      await page.route('**/cdn.paddle.com/**', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: fakePaddle,
        }),
      )

      await page.goto('/billing')
      await expect(page.getByText('฿25,573.00')).toBeVisible()

      // No sideways scroll.
      const widths = await page.evaluate<{ scroll: number; window: number }>(
        '({ scroll: document.documentElement.scrollWidth, window: window.innerWidth })',
      )
      expect(widths.scroll).toBe(widths.window)

      // The main action (the blue button of the recommended plan) and the
      // cancel button at the foot can be scrolled to and pressed.
      const upgrade = page.getByRole('button', { name: 'Перейти на Advanced' })
      const cancel = page.getByRole('button', { name: 'Отменить подписку' })
      await expect(upgrade).toBeVisible()
      await cancel.scrollIntoViewIfNeeded()
      await expect(cancel).toBeInViewport()

      // A keyboard user sees where the focus is.
      await upgrade.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      await expect(upgrade).not.toHaveCSS('outline-style', 'none')

      if (shots) {
        await page.evaluate('window.scrollTo(0, 0)')
        await page.screenshot({
          path: `${shots}/billing-${size.width}.png`,
          fullPage: true,
        })
      }
    })
  })
}
