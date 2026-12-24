import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TabsRounded } from 'ted-ui/TabsRounded'
import { Typography } from 'ted-ui/Typography'

import type {
  BillingControllerDescribe200,
  BillingControllerDescribe200Paddle,
} from '@/api/generated.schemas'
import { useCurrentBusiness } from '@/business/currentBusiness'
import styles from './Billing.module.scss'
import { SwitchDialog, type SwitchTarget } from './SwitchDialog'
import { TierCard } from './TierCard'
import { TIERS } from './tiers'
import { useCheckout } from './useCheckout'
import { usePricePreview } from './usePricePreview'
import { useSwitchPlan } from './useSwitchPlan'

type Interval = 'MONTH' | 'YEAR'

// The plans for a month or a year, each with Paddle's price. Without a
// subscription each has «Subscribe»; with one, the current plan is marked and
// the others offer «Switch» (after a question).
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
  const [target, setTarget] = useState<SwitchTarget>()
  const opener = useRef<HTMLElement | null>(null)
  const prices = usePricePreview(billing)
  const checkout = useCheckout(business.id, paddle)
  const switcher = useSwitchPlan(business.id)
  const { subscription } = billing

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
          const price = prices.data?.[plan.priceId]
          const current =
            subscription?.plan === tier.plan &&
            subscription.interval === interval
          return (
            <TierCard
              key={tier.plan}
              tier={tier}
              interval={interval}
              price={price}
              priceLoading={prices.isPending && prices.fetchStatus !== 'idle'}
              staffLimit={plan.staffLimit}
              subscribing={
                checkout.isPending && checkout.variables?.plan === tier.plan
              }
              onSubscribe={
                subscription
                  ? undefined
                  : () => checkout.mutate({ plan: tier.plan, interval })
              }
              current={current}
              onSwitch={
                subscription && !current
                  ? (button) => {
                      opener.current = button
                      switcher.reset()
                      setTarget({
                        tier,
                        interval,
                        price,
                        staffLimit: plan.staffLimit,
                      })
                    }
                  : undefined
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
      {switcher.data === 'late' && !target && (
        <Typography variant="t2" role="status">
          {t('billing.switch.late')}
        </Typography>
      )}
      <SwitchDialog
        target={target}
        staffCount={billing.staffCount}
        loading={switcher.isPending}
        failed={switcher.isError}
        finalFocus={opener}
        onClose={() => setTarget(undefined)}
        onConfirm={() =>
          target &&
          switcher.mutate(
            { plan: target.tier.plan, interval: target.interval },
            { onSuccess: () => setTarget(undefined) },
          )
        }
      />
    </section>
  )
}
