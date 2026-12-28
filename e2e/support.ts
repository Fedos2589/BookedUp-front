import type { Page } from '@playwright/test'

export const businessId = '00000000-0000-4000-8000-000000000002'

export const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
})

export type Role = 'OWNER' | 'ADMIN' | 'MASTER'

// Answers `/api/me` as a member of one business with that role: user id '1'.
export const mockMe = (page: Page, role: Role) =>
  page.route('**/api/me', (route) =>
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
            role,
          },
        ],
      }),
    ),
  )
