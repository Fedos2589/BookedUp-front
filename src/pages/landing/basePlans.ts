import type { PriceQuote } from '@/billing/pricePreview'

export type Plan = 'STARTER' | 'PRO' | 'ADVANCED'

export type LandingPlans = Record<
  Plan,
  { staffLimit: number | null; MONTH: PriceQuote; YEAR: PriceQuote }
>

const usd = (cents: number): PriceQuote => ({
  text: `$${(cents / 100).toFixed(2)}`,
  total: String(cents),
  currency: 'USD',
})

// What the landing shows until the back and Paddle answer, and when they can't:
// the base USD prices (BookedUp-back `docs/pricing.md`) and the plans' limits.
export const BASE_PLANS: LandingPlans = {
  STARTER: { staffLimit: 2, MONTH: usd(1299), YEAR: usd(12999) },
  PRO: { staffLimit: 8, MONTH: usd(3999), YEAR: usd(39999) },
  ADVANCED: { staffLimit: null, MONTH: usd(8999), YEAR: usd(89999) },
}
