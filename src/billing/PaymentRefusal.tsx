import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useBillingControllerDescribe } from '@/api/billing/billing'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import { paymentRequiredCode } from './paymentRequired'

// What a form says when the back answers 402: the subscription is over (the
// owner gets a link to renew it), or the plan has no room for another master
// (the limit comes from the billing state, not from the error's message).
// Nothing for any other error: the form says its own.
export function PaymentRefusal({ error }: { error: unknown }) {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const code = paymentRequiredCode(error)
  // Cached by the cabinet's banner, so this asks again only if it is not there.
  const billing = useBillingControllerDescribe(business.id, {
    query: { enabled: code === 'staffLimit' },
  })
  if (!code) return null

  const limit = billing.data?.staffLimit
  const plan = billing.data?.subscription?.plan
  const text =
    code === 'subscriptionRequired'
      ? t('billing.refusal.subscriptionRequired')
      : limit == null
        ? t('billing.refusal.staffLimit')
        : plan
          ? t('billing.refusal.onPlan', {
              plan: t(`billing.plans.${plan}`),
              count: limit,
            })
          : t('billing.refusal.noPlan', { count: limit })

  return (
    <>
      <Typography variant="t4" color="red-300" role="alert">
        {text}
      </Typography>
      {roleCan(business.role, 'manageBilling') && (
        <Button
          variant="ghost"
          colorScheme="blue"
          render={<Link to="/billing" />}
          nativeButton={false}
          role="link"
        >
          {t('billing.refusal.open')}
        </Button>
      )}
    </>
  )
}
