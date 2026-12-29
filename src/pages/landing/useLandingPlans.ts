import { useQuery } from '@tanstack/react-query'

import { usePaddleConfigControllerGet } from '@/api/billing/billing'
import { pricePreviewOptions } from '@/billing/pricePreview'

import { BASE_PLANS, type LandingPlans, type Plan } from './basePlans'

// The pricing section's plans: the base ones at once, then the back's limits,
// then Paddle's prices in the visitor's currency — all six or none, so that two
// currencies never stand side by side.
export function useLandingPlans(): LandingPlans {
  // The app's retry rule: server errors are tried again, the 404 of «online
  // payment is off» is not.
  const config = usePaddleConfigControllerGet().data
  const items = config?.plans ?? []
  const prices = useQuery({
    ...pricePreviewOptions(
      config,
      items.map((item) => item.priceId),
    ),
    enabled: !!config,
  }).data

  const itemOf = (plan: Plan, interval: 'MONTH' | 'YEAR') =>
    items.find((item) => item.plan === plan && item.interval === interval)
  const quoteOf = (plan: Plan, interval: 'MONTH' | 'YEAR') => {
    const item = itemOf(plan, interval)
    return item && prices?.[item.priceId]
  }
  const plans = Object.keys(BASE_PLANS) as Plan[]
  const quoted = plans.every(
    (plan) => quoteOf(plan, 'MONTH') && quoteOf(plan, 'YEAR'),
  )

  return Object.fromEntries(
    plans.map((plan) => {
      const base = BASE_PLANS[plan]
      const item = itemOf(plan, 'MONTH')
      return [
        plan,
        {
          staffLimit: item ? item.staffLimit : base.staffLimit,
          MONTH: quoted ? quoteOf(plan, 'MONTH')! : base.MONTH,
          YEAR: quoted ? quoteOf(plan, 'YEAR')! : base.YEAR,
        },
      ]
    }),
  ) as LandingPlans
}
