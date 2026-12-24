import type { ParseKeys } from 'i18next'

export interface Tier {
  plan: 'STARTER' | 'PRO' | 'ADVANCED'
  nameKey: ParseKeys
  descriptionKey: ParseKeys
  // The plan the owner is led to: tagged, and its button is the blue one.
  recommended?: true
}

// What every plan includes: said once above the plans, not on each of them.
export const SHARED_FEATURES: readonly ParseKeys[] = [
  'billing.features.booking',
  'billing.features.clients',
  'billing.features.reminders',
]

// What each plan is called and says about itself. What a plan costs and how
// many masters it allows come from the back's answer, not from here. The
// dearest first: the owner sees it before the cheaper ones.
export const TIERS: readonly Tier[] = [
  {
    plan: 'ADVANCED',
    recommended: true,
    nameKey: 'billing.plans.ADVANCED',
    descriptionKey: 'billing.tiers.ADVANCED',
  },
  {
    plan: 'PRO',
    nameKey: 'billing.plans.PRO',
    descriptionKey: 'billing.tiers.PRO',
  },
  {
    plan: 'STARTER',
    nameKey: 'billing.plans.STARTER',
    descriptionKey: 'billing.tiers.STARTER',
  },
]
