import type { PriceQuote } from '@/billing/pricePreview'

// How much a year saves against twelve months, in whole percent. Only when both
// prices are known, in one currency, and the year is really cheaper.
export function yearlySaving(
  month: Pick<PriceQuote, 'total' | 'currency'> | undefined,
  year: Pick<PriceQuote, 'total' | 'currency'> | undefined,
): number | undefined {
  if (!month || !year || month.currency !== year.currency) return undefined
  const m = Number(month.total)
  const y = Number(year.total)
  if (!(m > 0) || !(y > 0)) return undefined
  const percent = Math.round((1 - y / (m * 12)) * 100)
  return percent > 0 ? percent : undefined
}
