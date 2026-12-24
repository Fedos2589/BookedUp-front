import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useCurrentBusiness } from '@/business/currentBusiness'
import styles from './Billing.module.scss'
import { useManagePayment } from './useManagePayment'

// «Manage payment»: opens Paddle's portal; a failure is said under the button.
export function PortalButton() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const portal = useManagePayment(business.id)
  return (
    <div className={styles.portal}>
      <Button
        variant="ghost"
        colorScheme="blue"
        loading={portal.isPending}
        onClick={() => portal.mutate(window.open('', '_blank'))}
      >
        {t('billing.managePayment')}
      </Button>
      {portal.isError && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('billing.portalFailed')}
        </Typography>
      )}
    </div>
  )
}
