import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { getMeControllerMeQueryKey } from '@/api/account/account'
import { useEmailVerificationControllerConfirm } from '@/api/auth/auth'
import { ApiError } from '@/apiFetch'
import { AuthLayout } from './AuthLayout'
import authStyles from './AuthLayout.module.scss'
import { authErrorText } from './authErrorText'
import { VerifyEmailDone } from './VerifyEmailDone'

const route = getRouteApi('/verify-email')

// The page the confirmation letter opens, for a guest and a signed-in user
// alike. It confirms on a press, not on open: mail scanners open links.
export function VerifyEmailPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { token } = route.useSearch()
  const confirm = useEmailVerificationControllerConfirm({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({
          queryKey: getMeControllerMeQueryKey(),
        }),
    },
  })
  const status = confirm.error instanceof ApiError ? confirm.error.status : 0

  if (!token) return <VerifyEmailDone outcome="broken" />
  if (status === 404) return <VerifyEmailDone outcome="broken" focus />
  if (confirm.isSuccess) return <VerifyEmailDone outcome="confirmed" focus />

  return (
    <AuthLayout title={t('auth.verify.title')}>
      {confirm.isError && (
        <Typography variant="t4" color="red-300" role="alert">
          {authErrorText(t, confirm.error)}
        </Typography>
      )}
      <ActionBar className={authStyles.actions}>
        <Button
          type="button"
          variant="solid"
          colorScheme="blue"
          fullWidth
          loading={confirm.isPending}
          onClick={() => confirm.mutate({ data: { token } })}
        >
          {t('auth.verify.submit')}
        </Button>
      </ActionBar>
    </AuthLayout>
  )
}
