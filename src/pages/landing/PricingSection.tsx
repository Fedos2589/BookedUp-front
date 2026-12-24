import type { ParseKeys } from 'i18next'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { TabsRounded } from 'ted-ui/TabsRounded'
import { Tag } from 'ted-ui/Tag'
import { Typography } from 'ted-ui/Typography'

import styles from './PricingSection.module.scss'

type Interval = 'MONTH' | 'YEAR'
type Plan = 'STARTER' | 'PRO' | 'ADVANCED'

const PLANS: readonly {
  plan: Plan
  nameKey: ParseKeys
  descriptionKey: ParseKeys
  recommended?: true
  staffLimit: number | null
}[] = [
  {
    plan: 'ADVANCED',
    recommended: true,
    nameKey: 'billing.plans.ADVANCED',
    descriptionKey: 'billing.tiers.ADVANCED',
    staffLimit: null,
  },
  {
    plan: 'PRO',
    nameKey: 'billing.plans.PRO',
    descriptionKey: 'billing.tiers.PRO',
    staffLimit: 5,
  },
  {
    plan: 'STARTER',
    nameKey: 'billing.plans.STARTER',
    descriptionKey: 'billing.tiers.STARTER',
    staffLimit: 1,
  },
]

const BASE_PRICES: Record<Plan, Record<Interval, string>> = {
  ADVANCED: { MONTH: '$120', YEAR: '$1,200' },
  PRO: { MONTH: '$40', YEAR: '$400' },
  STARTER: { MONTH: '$10', YEAR: '$100' },
}

const YEARLY_SAVING = 17

export function PricingSection({
  signedIn,
}: {
  // undefined: GET /me has not answered yet.
  signedIn: boolean | undefined
}) {
  const { t } = useTranslation()
  const [interval, setInterval] = useState<Interval>('YEAR')

  return (
    <section className={styles.section} aria-labelledby="pricing-title">
      <Typography
        variant="h2"
        component="h2"
        id="pricing-title"
        className={styles.title}
      >
        {t('landing.pricing.title')}
      </Typography>
      <div className={styles.toggle}>
        <TabsRounded
          value={interval}
          onChange={(v) => setInterval(v as Interval)}
          aria-label={t('billing.period')}
          data={[
            { value: 'YEAR', label: t('billing.year') },
            { value: 'MONTH', label: t('billing.month') },
          ]}
        />
        {interval === 'YEAR' && (
          <Tag
            label={t('billing.saving', { percent: YEARLY_SAVING })}
            colorScheme="emerald"
          />
        )}
      </div>
      <ul className={styles.plans}>
        {PLANS.map(
          ({ plan, nameKey, descriptionKey, recommended, staffLimit }) => (
            <li
              key={plan}
              className={
                recommended
                  ? `${styles.plan} ${styles.recommended}`
                  : styles.plan
              }
            >
              <div className={styles.planHeader}>
                <Typography variant="h4" component="h3">
                  {t(nameKey)}
                </Typography>
                {recommended && (
                  <Tag label={t('billing.recommended')} colorScheme="orange" />
                )}
              </div>
              <Typography variant="t3" color="grey-500">
                {t(descriptionKey)}
              </Typography>
              <Typography variant="h5" component="p" className={styles.masters}>
                {staffLimit === null
                  ? t('billing.mastersUnlimited')
                  : t('billing.masters', { count: staffLimit })}
              </Typography>
              <div className={styles.priceRow}>
                <Typography variant="h3" component="span">
                  {BASE_PRICES[plan][interval]}
                </Typography>
                <Typography variant="t3" color="grey-500">
                  {t(
                    interval === 'YEAR'
                      ? 'billing.perYear'
                      : 'billing.perMonth',
                  )}
                </Typography>
              </div>
              <div className={styles.action}>
                {signedIn === undefined ? (
                  <Button
                    variant="solid"
                    colorScheme={recommended ? 'blue' : 'outline'}
                    fullWidth
                    loading
                  >
                    {t('landing.cta')}
                  </Button>
                ) : (
                  <Button
                    variant="solid"
                    colorScheme={recommended ? 'blue' : 'outline'}
                    fullWidth
                    nativeButton={false}
                    role="link"
                    render={<Link to={signedIn ? '/today' : '/sign-up'} />}
                  >
                    {t(signedIn ? 'landing.ctaSigned' : 'landing.cta')}
                  </Button>
                )}
              </div>
            </li>
          ),
        )}
      </ul>
      <Typography
        variant="t3"
        component="p"
        color="grey-400"
        className={styles.trial}
      >
        {t('landing.trialNote')}
      </Typography>
    </section>
  )
}
