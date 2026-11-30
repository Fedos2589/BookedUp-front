import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'
import { z } from 'zod'

import { usePasswordResetControllerConfirm } from '@/api/auth/auth'
import { ApiError } from '@/apiFetch'
import { fieldErrorText } from '@/forms/fieldError'
import { PasswordInput } from '@/forms/PasswordInput'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import { AuthLayout } from './AuthLayout'
import authStyles from './AuthLayout.module.scss'
import { newPasswordSchema } from './newPassword'
import { ResetLinkGone } from './ResetLinkGone'

const resetSchema = z.object({ password: newPasswordSchema })

type ResetForm = z.infer<typeof resetSchema>

const route = getRouteApi('/reset-password')

export function ResetPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { token } = route.useSearch()
  const form = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '' },
  })
  const confirm = usePasswordResetControllerConfirm({
    mutation: {
      // The back ended every session of this account and signed nobody in:
      // what is cached belongs to a session that is gone.
      onSuccess: async () => {
        queryClient.clear()
        await navigate({ to: '/sign-in', search: { reset: 1 } })
      },
    },
  })
  const { errors } = form.formState
  // Typed input holds back a new app version's reload (src/pwa).
  useUnsavedInput(form.formState.isDirty)

  if (!token) return <ResetLinkGone reason="invalid" />
  if (confirm.error instanceof ApiError && confirm.error.status === 404)
    return <ResetLinkGone reason="expired" />

  return (
    <AuthLayout title={t('auth.reset.title')}>
      <form
        className={authStyles.form}
        noValidate
        onSubmit={form.handleSubmit(({ password }) =>
          confirm.mutate({ data: { token, password } }),
        )}
      >
        <PasswordInput
          label={t('auth.reset.newPassword')}
          autoComplete="new-password"
          fullWidth
          error={!!errors.password}
          errorText={fieldErrorText(t, errors.password)}
          {...form.register('password')}
        />
        {confirm.isError && (
          <Typography variant="t4" color="red-300" role="alert">
            {confirm.error instanceof ApiError && confirm.error.status === 429
              ? t('auth.tooManyAttempts')
              : t('auth.failed')}
          </Typography>
        )}
        <ActionBar className={authStyles.actions}>
          <Button
            type="submit"
            variant="solid"
            colorScheme="black"
            fullWidth
            loading={confirm.isPending}
          >
            {t('auth.reset.submit')}
          </Button>
        </ActionBar>
      </form>
    </AuthLayout>
  )
}
