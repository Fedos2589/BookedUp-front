import type { ParseKeys } from 'i18next'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { TabsRounded } from 'ted-ui/TabsRounded'
import { Tag } from 'ted-ui/Tag'
import { Typography } from 'ted-ui/Typography'

import { yearlySaving } from '@/billing/yearlySaving'

import type { Plan } from './basePlans'
import styles from './PricingSection.module.scss'
import { useLandingPlans } from './useLandingPlans'

type Interval = 'MONTH' | 'YEAR'

const PLANS: readonly {
  plan: Plan
  nameKey: ParseKeys
  descriptionKey: ParseKeys
  recommended?: true
}[] = [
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

export function PricingSection({
  signedIn,
}: {
  // undefined: GET /me has not answered yet.
  signedIn: boolean | undefined
}) {
  const { t } = useTranslation()
  const [interval, setInterval] = useState<Interval>('YEAR')
  const plans = useLandingPlans()
  // The saving of a year, per plan; one badge by the toggle when all agree.
  const savings = PLANS.map(({ plan }) =>
    yearlySaving(plans[plan].MONTH, plans[plan].YEAR),
  )
  const common = savings.every((value) => value && value === savings[0])
    ? savings[0]
    : undefined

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
        {common && (
          <Tag
            label={t('billing.saving', { percent: common })}
            colorScheme="emerald"
          />
        )}
      </div>
      <ul className={styles.plans}>
        {PLANS.map(({ plan, nameKey, descriptionKey, recommended }, index) => {
          const { staffLimit } = plans[plan]
          const saving = common ? undefined : savings[index]
          return (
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
                  {plans[plan][interval].text}
                </Typography>
                <Typography variant="t3" color="grey-500">
                  {t(
                    interval === 'YEAR'
                      ? 'billing.perYear'
                      : 'billing.perMonth',
                  )}
                </Typography>
                {interval === 'YEAR' && saving && (
                  <Tag
                    label={t('billing.saving', { percent: saving })}
                    colorScheme="emerald"
                  />
                )}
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
          )
        })}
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
