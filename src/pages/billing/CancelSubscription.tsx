import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { ConfirmDialog } from 'ted-ui/ConfirmDialog'
import { Typography } from 'ted-ui/Typography'

import { useCurrentBusiness } from '@/business/currentBusiness'
import { dayYearIn } from '@/dates'
import styles from './Billing.module.scss'
import { useManagePayment } from './useManagePayment'

// «Cancel subscription»: a plain, labelled button at the foot of the page, as a
// quiet secondary action. The cancel itself is done in Paddle's portal, so the
// dialog says what happens and that the payer signs in with the paying email;
// «Continue» opens the portal in a new tab.
export function CancelSubscription({
  periodEndsAt,
  pastDue,
}: {
  // Unknown while the payment service has not told: the button stays.
  periodEndsAt: string | null | undefined
  // The payment failed: the subscription is not «working until the end».
  pastDue: boolean
}) {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()
  const portal = useManagePayment(business.id)
  const [asking, setAsking] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  const date = periodEndsAt
    ? (dayYearIn(new Date(periodEndsAt), business.timeZone, i18n.language) ??
      periodEndsAt.slice(0, 10))
    : undefined

  return (
    <section className={styles.cancel}>
      <Button
        variant="ghost"
        colorScheme="grey"
        size="small"
        onClick={(event) => {
          opener.current = event.currentTarget
          portal.reset()
          setAsking(true)
        }}
      >
        {t('billing.cancel.button')}
      </Button>
      <ConfirmDialog
        isVisible={asking}
        title={t('billing.cancel.title')}
        confirmLabel={t('billing.cancel.confirm')}
        cancelLabel={t('billing.cancel.keep')}
        loading={portal.isPending}
        finalFocus={opener}
        // The request is on its way: closing now would not take it back.
        onClose={() => !portal.isPending && setAsking(false)}
        onConfirm={() => portal.open({ onSuccess: () => setAsking(false) })}
      >
        {!pastDue && (
          <Typography variant="t2" component="p">
            {date
              ? t('billing.cancel.text', { date })
              : t('billing.cancel.textNoDate')}
          </Typography>
        )}
        <Typography variant="t2" component="p">
          {t('billing.cancel.email')}
        </Typography>
        {portal.isError && (
          <Typography variant="t4" component="p" color="red-300" role="alert">
            {t('billing.portalFailed')}
          </Typography>
        )}
      </ConfirmDialog>
    </section>
  )
}
