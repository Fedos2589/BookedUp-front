import { expect, test } from '@playwright/test'

test.use({
  locale: 'en-US',
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 844 },
})

const businessId = '00000000-0000-4000-8000-000000000002'
const staffId = '00000000-0000-4000-8000-000000000021'
const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
})
const weeklyWindow = (
  weekday: number,
  startMinute: number,
  durationMinutes: number,
) => ({
  weekday,
  startMinute,
  durationMinutes,
  slotMinutes: 30,
  title: null,
})

// A week with two intervals on Monday: the row with the most in it must fit.
test('the week fits a phone: a day is a row and nothing overflows sideways', async ({
  page,
}) => {
  await page.route('**/api/me', (route) =>
    route.fulfill(
      json({
        user: { id: '1', email: 'anna@example.com', name: 'Anna' },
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
  await page.route('**/api/businesses/*/staff', (route) =>
    route.fulfill(
      json([
        {
          id: staffId,
          name: 'Vera',
          userId: null,
          archived: false,
          scheduleMode: 'HOURS',
        },
      ]),
    ),
  )
  await page.route('**/api/businesses/*/members', (route) =>
    route.fulfill(json([])),
  )
  await page.route('**/weekly-windows', (route) =>
    route.fulfill(
      json({
        windows: [
          weeklyWindow(1, 540, 240),
          weeklyWindow(1, 780, 240),
          weeklyWindow(2, 540, 480),
        ],
      }),
    ),
  )
  await page.route('**/day-overrides*', (route) => route.fulfill(json([])))
  await page.route('**/time-off*', (route) => route.fulfill(json([])))
  await page.goto('/schedule')

  await expect(page.getByLabel('Monday: from')).toHaveCount(2)
  expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(390)

  // The first interval has no «add» but keeps its place: the times line up.
  const [first, second] = await page.getByLabel('Monday: from').all()
  expect((await first.boundingBox())!.width).toBeCloseTo(
    (await second.boundingBox())!.width,
    0,
  )
  expect(
    await page.getByRole('group', { name: 'Monday', exact: true }).count(),
  ).toBe(1)
})
