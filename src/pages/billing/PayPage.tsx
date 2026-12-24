import { getRouteApi } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'

import { getPaddleConfigControllerGetQueryOptions } from '@/api/billing/billing'
import { getPaddle, onPaddleEvent } from '@/billing/paddle'
import { AuthLayout } from '@/pages/auth/AuthLayout'
import { PagePending } from '@/pages/PagePending'
import { useUnsavedInput } from '@/pwa/unsavedInput'

const route = getRouteApi('/pay')

// Paddle's default payment link: emails send customers here with ?_ptxn=…, and
// Paddle.js, once initialised, opens that transaction's checkout by itself. So
// the page starts Paddle, waits behind its overlay, and says what became of it:
// paid, closed or failed (the last two with a way to open it again).
export function PayPage() {
  const { t } = useTranslation()
  const { _ptxn: transaction } = route.useSearch()
  const [outcome, setOutcome] = useState<'completed' | 'closed' | 'error'>()
  const config = useQuery({
    ...getPaddleConfigControllerGetQueryOptions(),
    retry: false,
    enabled: !!transaction,
  })
  const paddle = useQuery({
    queryKey: ['paddle', config.data?.clientToken],
    queryFn: () => getPaddle(config.data!),
    enabled: !!config.data,
    retry: false,
    // A Paddle object is not data to refetch or garbage-collect.
    staleTime: Infinity,
  })
  // The card is being typed in Paddle's window: no new app version meanwhile.
  useUnsavedInput(!!paddle.data && !outcome)
  useEffect(
    () =>
      onPaddleEvent(({ name }) => {
        if (name === 'checkout.completed') setOutcome('completed')
        else if (name === 'checkout.error') setOutcome('error')
        else if (name === 'checkout.closed')
          setOutcome((now) => now ?? 'closed')
      }),
    [],
  )

  if (!transaction)
    return <AuthLayout title={t('billing.payNoLink')}>{null}</AuthLayout>
  if (config.isError || paddle.isError)
    return <AuthLayout title={t('billing.payUnavailable')}>{null}</AuthLayout>
  if (outcome === 'completed')
    return <AuthLayout title={t('billing.payDone')}>{null}</AuthLayout>
  if (outcome && paddle.data)
    return (
      <AuthLayout
        title={t(
          outcome === 'error' ? 'billing.payError' : 'billing.payClosed',
        )}
      >
        <Button
          variant="solid"
          colorScheme="blue"
          onClick={() => {
            setOutcome(undefined)
            paddle.data.Checkout.open({ transactionId: transaction })
          }}
        >
          {t('billing.payOpen')}
        </Button>
      </AuthLayout>
    )
  return <PagePending />
}
