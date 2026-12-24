import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import type { BillingControllerDescribe200 } from '@/api/generated.schemas'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { dayYearIn, monthDayIn } from '@/dates'
import styles from './Billing.module.scss'
import { PortalButton } from './PortalButton'

// Where the business stands: the trial's end, the plan and its next payment,
// or why bookings have stopped.
export function StateCard({
  billing,
}: {
  billing: BillingControllerDescribe200
}) {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()

  // The trial is short, so its end needs no year; a paid period may be a year long.
  const day = (iso: string | null | undefined, format = dayYearIn) =>
    iso
      ? (format(new Date(iso), business.timeZone, i18n.language) ??
        iso.slice(0, 10))
      : ''
  const { state, subscription } = billing
  // A cancelled subscription works to the end of the paid period.
  const endsAt = subscription?.cancelAt
  const date =
    state === 'trial'
      ? day(billing.trialEndsAt, monthDayIn)
      : day(endsAt ?? subscription?.currentPeriodEndsAt)
  const text =
    state === 'active' && endsAt
      ? t('billing.state.ending', { date })
      : t(`billing.state.${state}.text`, { date })

  return (
    <section className={styles.card} aria-labelledby="billing-state">
      <div className={styles.cardText}>
        <Typography variant="h5" component="h2" id="billing-state">
          {t(`billing.state.${state}.title`, {
            plan: subscription ? t(`billing.plans.${subscription.plan}`) : '',
          })}
        </Typography>
        <Typography
          variant="t2"
          color={
            state === 'pastDue' || state === 'expired' ? 'red-300' : 'grey-500'
          }
        >
          {text}
        </Typography>
      </div>
      {(subscription || billing.everSubscribed) && <PortalButton />}
    </section>
  )
}
