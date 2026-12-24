import { RiCheckLine } from '@remixicon/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Tag } from 'ted-ui/Tag'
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
import { SHARED_FEATURES, TIERS } from './tiers'
import { useCheckout } from './useCheckout'
import { usePricePreview } from './usePricePreview'
import { monthlyPrice } from './monthlyPrice'
import { yearlySaving } from './yearlySaving'
import { useSwitchWait } from './useSwitchWait'

type Interval = 'MONTH' | 'YEAR'

// The plans for a month or a year, each with Paddle's price. Without a
// subscription each has «Subscribe»; with one, the current plan is marked and
// the others offer «Switch» (after a question).
const priceIdOf = (
  billing: BillingControllerDescribe200,
  plan: string,
  interval: Interval,
) =>
  billing.plans.find((item) => item.plan === plan && item.interval === interval)
    ?.priceId ?? ''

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
  // The visitor's own pick; until there is one, the subscription's period
  // (which may arrive after the first render, when the webhook is late).
  const [chosen, setChosen] = useState<Interval>()
  const interval = chosen ?? billing.subscription?.interval ?? 'YEAR'
  const [target, setTarget] = useState<SwitchTarget>()
  const opener = useRef<HTMLElement | null>(null)
  const prices = usePricePreview(billing)
  const checkout = useCheckout(business.id, paddle)
  const switcher = useBillingControllerChangePlan()
  const { subscription } = billing
  const wait = useSwitchWait(subscription ?? undefined, refetch)
  // The back refuses a switch while a cancel is scheduled or the payment is
  // not in order: that is fixed in Paddle's portal, so the button is not offered.
  // A refusal for «already subscribed» (409) and an unclear answer to a switch
  // both mean the plan may differ from what the page shows: read it again.
  const settle = (error: unknown) => {
    if (error instanceof PaddleLoadError) return
    void refetch({ cancelRefetch: false })
  }
  // The saving of a year, per plan; one badge by the tab when all agree.
  const savings = TIERS.map((tier) =>
    yearlySaving(
      prices.data?.[priceIdOf(billing, tier.plan, 'MONTH')],
      prices.data?.[priceIdOf(billing, tier.plan, 'YEAR')],
    ),
  )
  const common = savings.every((value) => value && value === savings[0])
    ? savings[0]
    : undefined
  const canSwitch =
    subscription?.status === 'ACTIVE' &&
    !subscription.cancelAt &&
    wait.phase === 'idle'

  return (
    <section className={styles.section} aria-labelledby="billing-plans">
      <Typography variant="h5" component="h2" id="billing-plans">
        {t('billing.plansTitle')}
      </Typography>
      <div className={styles.periodRow}>
        <TabsRounded
          className={styles.period}
          aria-label={t('billing.period')}
          value={interval}
          onChange={setChosen}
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
      <div className={styles.included}>
        <Typography variant="t3" color="grey-500">
          {t('billing.included')}
        </Typography>
        <ul className={styles.includedList}>
          {SHARED_FEATURES.map((key) => (
            <li key={key}>
              <RiCheckLine size={16} aria-hidden />
              <Typography variant="t3">{t(key)}</Typography>
            </li>
          ))}
        </ul>
      </div>
      <ul className={styles.tiers}>
        {TIERS.map((tier, index) => {
          const plan = billing.plans.find(
            (item) => item.plan === tier.plan && item.interval === interval,
          )
          if (!plan) return null
          const quote = prices.data?.[plan.priceId]
          const price = quote?.text
          const current =
            subscription?.plan === tier.plan &&
            subscription.interval === interval
          return (
            <TierCard
              key={tier.plan}
              tier={tier}
              interval={interval}
              price={price}
              perMonth={
                interval === 'YEAR'
                  ? monthlyPrice(quote, navigator.language)
                  : undefined
              }
              saving={common ? undefined : savings[index]}
              priceLoading={prices.isPending && prices.fetchStatus !== 'idle'}
              staffLimit={plan.staffLimit}
              staffCount={billing.staffCount}
              subscribing={
                checkout.isPending && checkout.variables?.plan === tier.plan
              }
              onSubscribe={
                subscription || awaitingPayment
                  ? undefined
                  : () =>
                      checkout.mutate(
                        { plan: tier.plan, interval },
                        { onError: (error) => settle(error) },
                      )
              }
              // One checkout at a time: a second would open a second window.
              subscribeDisabled={checkout.isPending}
              current={current}
              samePlan={!current && subscription?.plan === tier.plan}
              onSwitch={
                canSwitch && !current
                  ? (button) => {
                      opener.current = button
                      switcher.reset()
                      setTarget({
                        tier,
                        interval,
                        samePlan: subscription?.plan === tier.plan,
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
            {t(
              checkout.error instanceof ApiError &&
                checkout.error.status === 409
                ? 'billing.alreadySubscribed'
                : 'billing.checkoutFailed',
            )}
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
              onError: (error) => {
                if (!(error instanceof ApiError && error.status === 409))
                  settle(error)
              },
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
