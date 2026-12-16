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
import { authErrorText } from './authErrorText'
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
  const status = confirm.error instanceof ApiError ? confirm.error.status : 0
  // Typed input holds back a new app version's reload (src/pwa), unless the
  // form is gone.
  useUnsavedInput(form.formState.isDirty && status !== 404)

  if (!token) return <ResetLinkGone reason="invalid" />
  if (status === 404) return <ResetLinkGone reason="expired" />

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
          helperText={t('validation.passwordMin')}
          fullWidth
          error={!!errors.password || status === 400}
          errorText={
            fieldErrorText(t, errors.password) ??
            // The back refused what the form let through: its rule changed.
            (status === 400 ? t('validation.invalid') : undefined)
          }
          {...form.register('password')}
        />
        {confirm.isError && status !== 400 && (
          <Typography variant="t4" color="red-300" role="alert">
            {authErrorText(t, confirm.error)}
          </Typography>
        )}
        <ActionBar className={authStyles.actions}>
          <Button
            type="submit"
            variant="solid"
            colorScheme="blue"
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
