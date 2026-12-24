import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'
import { Typography } from 'ted-ui/Typography'
import { z } from 'zod'

import { useSessionControllerSignIn } from '@/api/auth/auth'
import { ApiError } from '@/apiFetch'
import { meQueryKey } from '@/auth/session'
import { fieldErrorText } from '@/forms/fieldError'
import { PasswordInput } from '@/forms/PasswordInput'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import { AuthLayout } from './AuthLayout'
import authStyles from './AuthLayout.module.scss'
import { emailSchema } from './authEmail'
import { authErrorText } from './authErrorText'
import { AuthSwitch } from './AuthSwitch'

const signInSchema = z.object({
  email: emailSchema,
  // No minimum: the back still accepts passwords set under an older rule.
  password: z.string().min(1, 'validation.required'),
})

type SignInForm = z.infer<typeof signInSchema>

const route = getRouteApi('/sign-in')

// The back does not say which of the two is wrong: both fields are marked.
const isWrongLogin = (error: unknown) =>
  error instanceof ApiError && error.status === 401

export function SignInPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { invitation, reset } = route.useSearch()
  const form = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  })
  const signIn = useSessionControllerSignIn({
    mutation: {
      // Both fields are marked: the next try starts with the password.
      onError: (error) => {
        if (isWrongLogin(error))
          form.setFocus('password', { shouldSelect: true })
      },
      // The answer is what GET /me would give: cache it, the cabinet needs no refetch.
      onSuccess: async (account) => {
        queryClient.setQueryData(meQueryKey(), account)
        await (invitation
          ? navigate({ to: '/invite/$token', params: { token: invitation } })
          : navigate({ to: '/today' }))
      },
    },
  })
  const typedEmail = useWatch({ control: form.control, name: 'email' })
  const { errors } = form.formState
  const wrongLogin = signIn.isError && isWrongLogin(signIn.error)
  // Typed input holds back a new app version's reload (src/pwa).
  useUnsavedInput(form.formState.isDirty)

  return (
    <AuthLayout title={t('auth.signIn.title')}>
      {reset && (
        <Typography variant="t2" role="status">
          {t('auth.signIn.passwordChanged')}
        </Typography>
      )}
      <form
        className={authStyles.form}
        noValidate
        onSubmit={form.handleSubmit(
          (data) => signIn.mutate({ data }),
          // A form that does not pass is a new problem: the old 401 is not about it.
          () => signIn.reset(),
        )}
      >
        <Input
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          fullWidth
          error={!!errors.email || wrongLogin}
          errorText={fieldErrorText(t, errors.email)}
          {...form.register('email')}
        />
        <PasswordInput
          label={t('auth.password')}
          autoComplete="current-password"
          fullWidth
          error={!!errors.password || wrongLogin}
          errorText={
            fieldErrorText(t, errors.password) ??
            (wrongLogin ? t('auth.signIn.invalidCredentials') : undefined)
          }
          {...form.register('password')}
        />
        <div className={authStyles.forgot}>
          <Button
            variant="ghost"
            colorScheme="blue"
            size="small"
            nativeButton={false}
            role="link"
            render={
              <Link
                to="/forgot-password"
                search={{ email: typedEmail.trim() || undefined }}
              />
            }
          >
            {t('auth.signIn.forgot')}
          </Button>
        </div>
        {signIn.isError && !wrongLogin && (
          <Typography variant="t4" color="red-300" role="alert">
            {authErrorText(t, signIn.error)}
          </Typography>
        )}
        <ActionBar className={authStyles.actions}>
          <Button
            type="submit"
            variant="solid"
            colorScheme="blue"
            fullWidth
            loading={signIn.isPending}
          >
            {t('auth.signIn.submit')}
          </Button>
        </ActionBar>
      </form>
      <AuthSwitch
        question={t('auth.signIn.noAccount')}
        link={
          invitation ? (
            // Came from an invitation: an account is made there, joining it.
            <Link to="/invite/$token" params={{ token: invitation }} />
          ) : (
            <Link to="/sign-up" />
          )
        }
      >
        {t('auth.signIn.toSignUp')}
      </AuthSwitch>
    </AuthLayout>
  )
}
