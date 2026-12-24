import { Navigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import { useBillingControllerDescribe } from '@/api/billing/billing'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import styles from './Billing.module.scss'
import { StateCard } from './StateCard'

// The owner's page for the subscription: where the business stands, then the
// plans (billing.test.tsx; tiers come with the checkout).
export function BillingPage() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const allowed = roleCan(business.role, 'manageBilling')
  const billing = useBillingControllerDescribe(business.id, {
    query: { enabled: allowed },
  })

  // The navigation has no link here for this role; an address typed by hand
  // lands on the dashboard, without asking the back for what it would refuse.
  if (!allowed) return <Navigate to="/" replace />

  return (
    <main className={styles.page}>
      <Typography variant="h3" component="h1">
        {t('billing.title')}
      </Typography>
      {billing.data ? (
        <StateCard billing={billing.data} />
      ) : billing.isError ? (
        <div className={styles.failed}>
          <Typography variant="t4" color="red-300" role="alert">
            {t('billing.loadFailed')}
          </Typography>
          <Button
            variant="ghost"
            colorScheme="black"
            loading={billing.isFetching}
            onClick={() => void billing.refetch()}
          >
            {t('common.tryAgain')}
          </Button>
        </div>
      ) : (
        <Spinner size="medium" aria-label={t('common.loading')} />
      )}
    </main>
  )
}
