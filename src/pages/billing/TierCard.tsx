import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Skeleton } from 'ted-ui/Skeleton/Skeleton'
import { Tag } from 'ted-ui/Tag'
import { Typography } from 'ted-ui/Typography'

import styles from './Billing.module.scss'
import type { Tier } from './tiers'

// One plan: its name, who it is for, what it costs this period (Paddle's own
// text) and what it includes. `onSubscribe` is absent where there is nothing to
// buy; `current` marks the plan the business is on, `onSwitch` moves to this
// one (the opener is the dialog's finalFocus).
export function TierCard({
  tier,
  interval,
  price,
  priceLoading,
  perMonth,
  saving,
  staffLimit,
  staffCount,
  onSubscribe,
  subscribeDisabled,
  subscribing,
  current,
  samePlan,
  onSwitch,
}: {
  tier: Tier
  interval: 'MONTH' | 'YEAR'
  price: string | undefined
  priceLoading: boolean
  // A yearly price told per month, in the currency's own format.
  perMonth?: string
  // Percent a year saves, when this plan's own differs from the others'.
  saving?: number
  staffLimit: number | null
  // The masters the business has already: more than the plan takes is said
  // before the payment, not after the refusal.
  staffCount?: number
  onSubscribe?: () => void
  // Another plan's checkout is on its way; this one's own button is `loading`.
  subscribeDisabled?: boolean
  subscribing: boolean
  current?: boolean
  // The plan is the subscription's own, only the period differs.
  samePlan?: boolean
  onSwitch?: (opener: HTMLElement) => void
}) {
  const { t } = useTranslation()
  return (
    <li
      className={current ? `${styles.tier} ${styles.current}` : styles.tier}
      aria-current={current ? 'true' : undefined}
    >
      <div className={styles.tierInfo}>
        <div className={styles.tierName}>
          <Typography variant="h4" component="h3">
            {t(tier.nameKey)}
          </Typography>
          {current && <Tag label={t('billing.yourPlan')} colorScheme="blue" />}
          {!current && tier.recommended && (
            <Tag label={t('billing.recommended')} colorScheme="orange" />
          )}
        </div>
        <Typography variant="t3" color="grey-500">
          {t(tier.descriptionKey)}
        </Typography>
        <Typography variant="h4" component="p">
          {staffLimit === null
            ? t('billing.mastersUnlimited')
            : t('billing.masters', { count: staffLimit })}
        </Typography>
      </div>
      <div className={styles.tierAction}>
        <div className={styles.priceBlock}>
          <div className={styles.price}>
            {price ? (
              <>
                <Typography variant="h3" component="span">
                  {price}
                </Typography>
                <Typography variant="t3" color="grey-500">
                  {t(
                    interval === 'YEAR'
                      ? 'billing.perYear'
                      : 'billing.perMonth',
                  )}
                </Typography>
              </>
            ) : priceLoading ? (
              <Skeleton variant="text" className={styles.priceSkeleton} />
            ) : null}
            {interval === 'YEAR' && saving && (
              <Tag
                label={t('billing.saving', { percent: saving })}
                colorScheme="emerald"
              />
            )}
          </div>
          {perMonth && (
            <Typography variant="t3" color="grey-500">
              {t('billing.perMonthEquivalent', { price: perMonth })}
            </Typography>
          )}
        </div>
        {onSwitch && (
          <Button
            variant="solid"
            colorScheme={tier.recommended ? 'blue' : 'outline'}
            fullWidth
            onClick={(event) => onSwitch(event.currentTarget)}
          >
            {samePlan
              ? t(
                  interval === 'YEAR'
                    ? 'billing.switch.toYear'
                    : 'billing.switch.toMonth',
                )
              : t('billing.switch.button', { plan: t(tier.nameKey) })}
          </Button>
        )}
        {onSubscribe &&
          staffLimit !== null &&
          (staffCount ?? 0) > staffLimit && (
            <Typography variant="t3" color="red-300" component="p">
              {t('billing.switch.downgrade', {
                count: staffCount,
                limit: staffLimit,
              })}
            </Typography>
          )}
        {onSubscribe && (
          <Button
            variant="solid"
            colorScheme={tier.recommended ? 'blue' : 'outline'}
            fullWidth
            loading={subscribing}
            disabled={subscribeDisabled && !subscribing}
            onClick={onSubscribe}
          >
            {t('billing.subscribe')}
          </Button>
        )}
      </div>
    </li>
  )
}
