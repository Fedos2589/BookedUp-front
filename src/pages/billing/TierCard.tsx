import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Skeleton } from 'ted-ui/Skeleton/Skeleton'
import { Typography } from 'ted-ui/Typography'

import styles from './Billing.module.scss'
import type { Tier } from './tiers'

// One plan: its name, who it is for, what it costs this period (Paddle's own
// text) and what it includes. `onSubscribe` is absent where there is nothing to
// buy (a live subscription changes plan elsewhere).
export function TierCard({
  tier,
  interval,
  price,
  priceLoading,
  staffLimit,
  onSubscribe,
  subscribing,
}: {
  tier: Tier
  interval: 'MONTH' | 'YEAR'
  price: string | undefined
  priceLoading: boolean
  staffLimit: number | null
  onSubscribe?: () => void
  subscribing: boolean
}) {
  const { t } = useTranslation()
  return (
    <li className={styles.tier}>
      <Typography variant="h4" component="h3">
        {t(tier.nameKey)}
      </Typography>
      <Typography variant="t3" color="grey-500">
        {t(tier.descriptionKey)}
      </Typography>
      <div className={styles.price}>
        {price ? (
          <>
            <Typography variant="h3" component="span">
              {price}
            </Typography>
            <Typography variant="t3" color="grey-500">
              {t(interval === 'YEAR' ? 'billing.perYear' : 'billing.perMonth')}
            </Typography>
          </>
        ) : priceLoading ? (
          <Skeleton variant="text" className={styles.priceSkeleton} />
        ) : null}
      </div>
      <ul className={styles.features}>
        <li>
          <Typography variant="t2">
            {staffLimit === null
              ? t('billing.mastersUnlimited')
              : t('billing.masters', { count: staffLimit })}
          </Typography>
        </li>
        {tier.featureKeys.map((key) => (
          <li key={key}>
            <Typography variant="t2">{t(key)}</Typography>
          </li>
        ))}
      </ul>
      {onSubscribe && (
        <Button
          variant="solid"
          colorScheme="blue"
          fullWidth
          loading={subscribing}
          onClick={onSubscribe}
        >
          {t('billing.subscribe')}
        </Button>
      )}
    </li>
  )
}
