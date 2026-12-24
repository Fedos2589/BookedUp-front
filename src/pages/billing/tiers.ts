import type { ParseKeys } from 'i18next'

export interface Tier {
  plan: 'STARTER' | 'PRO' | 'ADVANCED'
  nameKey: ParseKeys
  descriptionKey: ParseKeys
  featureKeys: ParseKeys[]
}

// What each plan is called and says about itself. What a plan costs and how
// many masters it allows come from the back's answer, not from here.
const shared: ParseKeys[] = [
  'billing.features.booking',
  'billing.features.clients',
  'billing.features.reminders',
]

export const TIERS: readonly Tier[] = [
  {
    plan: 'STARTER',
    nameKey: 'billing.plans.STARTER',
    descriptionKey: 'billing.tiers.STARTER',
    featureKeys: shared,
  },
  {
    plan: 'PRO',
    nameKey: 'billing.plans.PRO',
    descriptionKey: 'billing.tiers.PRO',
    featureKeys: shared,
  },
  {
    plan: 'ADVANCED',
    nameKey: 'billing.plans.ADVANCED',
    descriptionKey: 'billing.tiers.ADVANCED',
    featureKeys: shared,
  },
]
