import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useBillingControllerDescribe } from '@/api/billing/billing'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import { monthDayIn } from '@/dates'
import { useNow } from '@/useNow'
import styles from './BillingBanner.module.scss'

const DAY_MS = 86_400_000
// The trial is worth a warning for its last days only.
const WARN_DAYS = 3

// Above every cabinet page, for every member: the trial is about to end, a
// payment failed, or the subscription is over. The owner is sent to the
// subscription page; the others are told whom to ask. Nothing for a business
// that pays nothing, or one in good standing.
export function BillingBanner() {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()
  const now = useNow()
  const billing = useBillingControllerDescribe(business.id)
  if (!billing.data) return null

  const { state, trialEndsAt } = billing.data
  const endsAt = new Date(trialEndsAt)
  const trialEnding =
    state === 'trial' &&
    endsAt > now &&
    (endsAt.getTime() - now.getTime()) / DAY_MS <= WARN_DAYS
  if (!trialEnding && state !== 'pastDue' && state !== 'expired') return null

  const text = trialEnding
    ? t('billing.banner.trial', {
        date:
          monthDayIn(endsAt, business.timeZone, i18n.language) ??
          trialEndsAt.slice(0, 10),
      })
    : t(
        state === 'pastDue'
          ? 'billing.banner.pastDue'
          : 'billing.banner.expired',
      )

  return (
    <div
      className={trialEnding ? styles.warning : styles.alert}
      role="status"
      aria-label={t('billing.banner.label')}
    >
      <Typography variant="t2">{text}</Typography>
      {roleCan(business.role, 'manageBilling') ? (
        <Button
          variant="ghost"
          colorScheme="black"
          render={<Link to="/billing" />}
          nativeButton={false}
          role="link"
        >
          {t('billing.banner.open')}
        </Button>
      ) : (
        <Typography variant="t3" color="grey-500">
          {t('billing.banner.askOwner')}
        </Typography>
      )}
    </div>
  )
}
