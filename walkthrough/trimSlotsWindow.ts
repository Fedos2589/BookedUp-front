import type { Page } from '@playwright/test'

// FINDING (blocks, finding 00.1 of docs/usability/book.md): the booking page asks for
// the times of `maxDaysAhead` (31) days after today, which is 32 days counted with
// both ends, and the back refuses more than 31 («to: More than 31 days after from»,
// 400): every booking page shows «Не удалось загрузить». The request is trimmed by a
// day so that the page opens and the rest can be seen. Goes away with fix F0 of the
// plan (delete this file and its calls in the specs).
export async function trimSlotsWindow(page: Page) {
  await page.route('**/api/public/businesses/*/slots*', async (route) => {
    const url = new URL(route.request().url())
    const from = url.searchParams.get('from')
    if (from) {
      const last = new Date(`${from}T00:00:00Z`)
      last.setUTCDate(last.getUTCDate() + 30)
      url.searchParams.set('to', last.toISOString().slice(0, 10))
    }
    await route.continue({ url: url.toString() })
  })
}
