import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { TabsRounded } from 'ted-ui/TabsRounded'
import { Typography } from 'ted-ui/Typography'

import type {
  BillingControllerDescribe200,
  BillingControllerDescribe200Paddle,
} from '@/api/generated.schemas'
import { useBillingControllerChangePlan } from '@/api/billing/billing'
import { ApiError } from '@/apiFetch'
import { PaddleLoadError } from '@/billing/paddle'
import { useCurrentBusiness } from '@/business/currentBusiness'
import styles from './Billing.module.scss'
import { SwitchDialog, type SwitchTarget } from './SwitchDialog'
import { TierCard } from './TierCard'
import { TIERS } from './tiers'
import { useCheckout } from './useCheckout'
import { usePricePreview } from './usePricePreview'
import { useSwitchWait } from './useSwitchWait'

type Interval = 'MONTH' | 'YEAR'

// The plans for a month or a year, each with Paddle's price. Without a
// subscription each has «Subscribe»; with one, the current plan is marked and
// the others offer «Switch» (after a question).
export function PlanTiers({
  billing,
  paddle,
  awaitingPayment,
  refetch,
}: {
  billing: BillingControllerDescribe200
  paddle: NonNullable<BillingControllerDescribe200Paddle>
  // Back from the checkout, the plan not here yet: a second payment would make
  // a second subscription.
  awaitingPayment: boolean
  refetch: (options: { cancelRefetch: boolean }) => unknown
}) {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const [interval, setInterval] = useState<Interval>(
    billing.subscription?.interval ?? 'MONTH',
  )
  const [target, setTarget] = useState<SwitchTarget>()
  const opener = useRef<HTMLElement | null>(null)
  const prices = usePricePreview(billing)
  const checkout = useCheckout(business.id, paddle)
  const switcher = useBillingControllerChangePlan()
  const { subscription } = billing
  const wait = useSwitchWait(subscription ?? undefined, refetch)
  // The back refuses a switch while a cancel is scheduled or the payment is
  // not in order: that is fixed in Paddle's portal, so the button is not offered.
  const canSwitch =
    subscription?.status === 'ACTIVE' &&
    !subscription.cancelAt &&
    wait.phase === 'idle'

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
                subscription || awaitingPayment
                  ? undefined
                  : () => checkout.mutate({ plan: tier.plan, interval })
              }
              current={current}
              onSwitch={
                canSwitch && !current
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
      {checkout.error instanceof PaddleLoadError ? (
        <div className={styles.failed}>
          <Typography variant="t4" color="red-300" role="alert">
            {t('billing.paddleLoadFailed')}
          </Typography>
          <Button
            variant="ghost"
            colorScheme="black"
            onClick={() => window.location.reload()}
          >
            {t('billing.reload')}
          </Button>
        </div>
      ) : (
        checkout.isError && (
          <Typography variant="t4" color="red-300" role="alert">
            {t('billing.checkoutFailed')}
          </Typography>
        )
      )}
      {wait.phase !== 'idle' && (
        <Typography variant="t2" role="status">
          {t(
            wait.phase === 'late'
              ? 'billing.switch.late'
              : 'billing.switch.waiting',
          )}
        </Typography>
      )}
      {subscription && !canSwitch && wait.phase === 'idle' && (
        <Typography variant="t3" color="grey-500">
          {t('billing.switch.unavailable')}
        </Typography>
      )}
      <SwitchDialog
        target={target}
        staffCount={billing.staffCount}
        loading={switcher.isPending}
        failure={
          switcher.error instanceof ApiError && switcher.error.status === 409
            ? 'conflict'
            : switcher.isError
              ? 'failed'
              : undefined
        }
        finalFocus={opener}
        // The request is on its way: closing now would not take it back.
        onClose={() => !switcher.isPending && setTarget(undefined)}
        onConfirm={() =>
          target &&
          switcher.mutate(
            {
              businessId: business.id,
              data: { plan: target.tier.plan, interval: target.interval },
            },
            {
              onSuccess: () => {
                setTarget(undefined)
                wait.start({
                  plan: target.tier.plan,
                  interval: target.interval,
                })
              },
            },
          )
        }
      />
    </section>
  )
}
