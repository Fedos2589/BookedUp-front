import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { getPaddleConfigControllerGetQueryOptions } from '@/api/billing/billing'
import { getPaddle } from '@/billing/paddle'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { PagePending } from '@/pages/PagePending'

// Paddle's default payment link: emails send customers here with ?_ptxn=…, and
// Paddle.js, once initialised, opens that transaction's checkout by itself. So
// the page only starts Paddle and waits behind its overlay.
export function PayPage() {
  const { t } = useTranslation()
  const config = useQuery({
    ...getPaddleConfigControllerGetQueryOptions(),
    retry: false,
  })
  const paddle = useQuery({
    queryKey: ['paddle', config.data?.clientToken],
    queryFn: () => getPaddle(config.data!),
    enabled: !!config.data,
    retry: false,
    // A Paddle object is not data to refetch or garbage-collect.
    staleTime: Infinity,
  })

  if (config.isError || paddle.isError) {
    return <AuthLayout title={t('billing.payUnavailable')}>{null}</AuthLayout>
  }
  return <PagePending />
}
