import type { PriceQuote } from './yearlySaving'

// A yearly price spread over twelve months, written in the page's language.
// Paddle's amount is in the currency's smallest units (cents), so the number of
// decimals comes from the currency itself. Nothing when the price is unknown.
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
    const digits = format.resolvedOptions().maximumFractionDigits ?? 2
    return format.format(total / 12 / 10 ** digits)
  } catch {
    // An unknown currency code or locale: better no hint than a wrong one.
    return undefined
  }
}
