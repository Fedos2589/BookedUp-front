import { Navigate, getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import { useBillingControllerDescribe } from '@/api/billing/billing'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import styles from './Billing.module.scss'
import { StateCard } from './StateCard'
import { PlanTiers } from './PlanTiers'
import { useManagePayment } from './useManagePayment'
import { usePaidPolling } from './usePaidPolling'

const route = getRouteApi('/cabinet/billing')

// The owner's page for the subscription: where the business stands, then the
// plans and the checkout. A business that pays nothing sees only the first.
export function BillingPage() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const { paid } = route.useSearch()
  const allowed = roleCan(business.role, 'manageBilling')
  const billing = useBillingControllerDescribe(business.id, {
    query: { enabled: allowed },
  })
  const portal = useManagePayment(business.id)
  const phase = usePaidPolling({
    businessId: business.id,
    paid: !!paid,
    active: billing.data?.state === 'active',
    refetch: billing.refetch,
  })

  // The navigation has no link here for this role; an address typed by hand
  // lands on the dashboard, without asking the back for what it would refuse.
  if (!allowed) return <Navigate to="/" replace />

  return (
    <main className={styles.page}>
      <Typography variant="h3" component="h1">
        {t('billing.title')}
      </Typography>
      {phase !== 'idle' && (
        <Typography variant="t2" role="status">
          {t(phase === 'late' ? 'billing.paidLate' : 'billing.paidWaiting')}
        </Typography>
      )}
      {billing.data ? (
        <>
          <StateCard billing={billing.data} />
          {(billing.data.subscription || billing.data.everSubscribed) && (
            <div className={styles.failed}>
              <Button
                variant="ghost"
                colorScheme="blue"
                loading={portal.isPending}
                onClick={() => portal.mutate()}
              >
                {t('billing.managePayment')}
              </Button>
              <Typography variant="t3" color="grey-500">
                {t('billing.portalHint')}
              </Typography>
              {portal.isError && (
                <Typography variant="t4" color="red-300" role="alert">
                  {t('billing.portalFailed')}
                </Typography>
              )}
            </div>
          )}
          {billing.data.paddle && billing.data.state !== 'exempt' && (
            <PlanTiers
              billing={billing.data}
              paddle={billing.data.paddle}
              awaitingPayment={phase !== 'idle'}
              refetch={billing.refetch}
            />
          )}
        </>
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
