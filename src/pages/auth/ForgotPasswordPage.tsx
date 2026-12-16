import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'
import { Typography } from 'ted-ui/Typography'
import { z } from 'zod'

import { usePasswordResetControllerRequest } from '@/api/auth/auth'
import { fieldErrorText } from '@/forms/fieldError'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import { AuthLayout } from './AuthLayout'
import authStyles from './AuthLayout.module.scss'
import { emailSchema } from './authEmail'
import { authErrorText } from './authErrorText'
import { AuthSwitch } from './AuthSwitch'
import { ForgotPasswordSent } from './ForgotPasswordSent'

const forgotSchema = z.object({ email: emailSchema })

type ForgotForm = z.infer<typeof forgotSchema>

const route = getRouteApi('/forgot-password')

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const { email } = route.useSearch()
  const [sent, setSent] = useState<{ email: string; at: number }>()
  const form = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: email ?? '' },
  })
  const request = usePasswordResetControllerRequest({
    mutation: {
      onSuccess: (_, { data }) =>
        setSent({ email: data.email, at: Date.now() }),
      // A refused «Send again» (429, network) waits a minute too, not a click away.
      onError: () => setSent((s) => s && { ...s, at: Date.now() }),
    },
  })
  const { errors } = form.formState
  // A new step: focus goes to its heading, not to the button that is gone.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const sentAt = sent?.at
  useEffect(() => {
    if (sentAt) headingRef.current?.focus()
  }, [sentAt])
  // Typed input holds back a new app version's reload (src/pwa).
  useUnsavedInput(form.formState.isDirty && !sent)

  const errorText = request.isError
    ? authErrorText(t, request.error)
    : undefined

  return (
    <AuthLayout title={t('auth.forgot.title')} headingRef={headingRef}>
      {sent ? (
        <ForgotPasswordSent
          key={sent.at}
          email={sent.email}
          sentAt={sent.at}
          resending={request.isPending}
          errorText={errorText}
          onResend={() => request.mutate({ data: { email: sent.email } })}
        />
      ) : (
        <form
          className={authStyles.form}
          noValidate
          onSubmit={form.handleSubmit((data) => request.mutate({ data }))}
        >
          <Typography variant="t2">{t('auth.forgot.intro')}</Typography>
          <Input
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            fullWidth
            error={!!errors.email}
            errorText={fieldErrorText(t, errors.email)}
            {...form.register('email')}
          />
          {errorText && (
            <Typography variant="t4" color="red-300" role="alert">
              {errorText}
            </Typography>
          )}
          <ActionBar className={authStyles.actions}>
            <Button
              type="submit"
              variant="solid"
              colorScheme="blue"
              fullWidth
              loading={request.isPending}
            >
              {t('auth.forgot.submit')}
            </Button>
          </ActionBar>
          <AuthSwitch link={<Link to="/sign-in" />}>
            {t('auth.forgot.backToSignIn')}
          </AuthSwitch>
        </form>
      )}
    </AuthLayout>
  )
}
