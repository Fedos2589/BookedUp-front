import type { PriceQuote } from '@/billing/pricePreview'

// Currencies Paddle counts in whole units. Every other one is in hundredths
// (forints and pesos included, though Intl shows them without decimals), so the
// divisor comes from Paddle's list, not from Intl.
// developer.paddle.com → Supported currencies.
const NO_MINOR_UNITS = new Set(['CLP', 'JPY', 'KRW', 'VND'])

// A yearly price spread over twelve months, written in the given locale (the
// browser's, like Paddle's own text next to it). Nothing when the price is unknown.
export function monthlyPrice(
  year: Pick<PriceQuote, 'total' | 'currency'> | undefined,
  locale: string,
): string | undefined {
  const total = Number(year?.total)
  if (!year || !(total > 0)) return undefined
  try {
    const format = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: year.currency,
    })
    const digits = NO_MINOR_UNITS.has(year.currency) ? 0 : 2
    return format.format(total / 12 / 10 ** digits)
  } catch {
    // An unknown currency code or locale: better no hint than a wrong one.
    return undefined
  }
}
