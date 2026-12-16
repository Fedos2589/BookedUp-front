import { Link } from '@tanstack/react-router'
import { Trans, useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import authStyles from './AuthLayout.module.scss'
import { AuthSwitch } from './AuthSwitch'
import { useResendCountdown } from './useResendCountdown'

// After the request: where the link went, and «Send again» once a minute has
// passed. The page remounts it (key) for every send, which restarts the wait.
export function ForgotPasswordSent({
  email,
  sentAt,
  resending,
  errorText,
  onResend,
}: {
  email: string
  sentAt: number
  resending: boolean
  errorText?: string
  onResend: () => void
}) {
  const { t } = useTranslation()
  const left = useResendCountdown(sentAt)

  return (
    <div className={authStyles.form}>
      <Typography variant="t2" role="status">
        <Trans
          i18nKey="auth.forgot.sent"
          values={{ email }}
          components={{ b: <strong /> }}
        />
      </Typography>
      {errorText && (
        <Typography variant="t4" color="red-300" role="alert">
          {errorText}
        </Typography>
      )}
      <ActionBar className={authStyles.actions}>
        <Button
          type="button"
          variant="ghost"
          colorScheme="blue"
          fullWidth
          disabled={left > 0}
          loading={resending}
          onClick={onResend}
        >
          {left > 0
            ? t('auth.forgot.sendAgainIn', { seconds: left })
            : t('auth.forgot.sendAgain')}
        </Button>
      </ActionBar>
      <AuthSwitch link={<Link to="/sign-in" />}>
        {t('auth.forgot.backToSignIn')}
      </AuthSwitch>
    </div>
  )
}
