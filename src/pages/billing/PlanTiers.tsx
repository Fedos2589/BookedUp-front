import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TabsRounded } from 'ted-ui/TabsRounded'
import { Typography } from 'ted-ui/Typography'

import type {
  BillingControllerDescribe200,
  BillingControllerDescribe200Paddle,
} from '@/api/generated.schemas'
import { useCurrentBusiness } from '@/business/currentBusiness'
import styles from './Billing.module.scss'
import { TierCard } from './TierCard'
import { TIERS } from './tiers'
import { useCheckout } from './useCheckout'
import { usePricePreview } from './usePricePreview'

type Interval = 'MONTH' | 'YEAR'

// The plans for a month or a year, each with Paddle's price and, where there
// is no subscription yet, «Subscribe».
export function PlanTiers({
  billing,
  paddle,
}: {
  billing: BillingControllerDescribe200
  paddle: NonNullable<BillingControllerDescribe200Paddle>
}) {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const [interval, setInterval] = useState<Interval>('MONTH')
  const prices = usePricePreview(billing)
  const checkout = useCheckout(business.id, paddle)

  return (
    <section className={styles.section} aria-labelledby="billing-plans">
      <Typography variant="h5" component="h2" id="billing-plans">
        {t('billing.plansTitle')}
      </Typography>
      <TabsRounded
        className={styles.period}
        aria-label={t('billing.period')}
        value={interval}
        onChange={setInterval}
        data={[
          { value: 'MONTH', label: t('billing.month') },
          { value: 'YEAR', label: t('billing.year') },
        ]}
      />
      <ul className={styles.tiers}>
        {TIERS.map((tier) => {
          const plan = billing.plans.find(
            (item) => item.plan === tier.plan && item.interval === interval,
          )
          if (!plan) return null
          return (
            <TierCard
              key={tier.plan}
              tier={tier}
              interval={interval}
              price={prices.data?.[plan.priceId]}
              priceLoading={prices.isPending && prices.fetchStatus !== 'idle'}
              staffLimit={plan.staffLimit}
              subscribing={
                checkout.isPending && checkout.variables?.plan === tier.plan
              }
              onSubscribe={
                billing.subscription
                  ? undefined
                  : () => checkout.mutate({ plan: tier.plan, interval })
              }
            />
          )
        })}
      </ul>
      {checkout.isError && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('billing.checkoutFailed')}
        </Typography>
      )}
    </section>
  )
}
