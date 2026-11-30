import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import authStyles from './AuthLayout.module.scss'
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
        {t('auth.forgot.sent', { email })}
      </Typography>
      {errorText && (
        <Typography variant="t4" color="red-300" role="alert">
          {errorText}
        </Typography>
      )}
      <ActionBar className={authStyles.actions}>
        <Button
          type="button"
          variant="solid"
          colorScheme="black"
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
      <Typography variant="t4">
        <Link to="/sign-in" className={authStyles.link}>
          {t('auth.forgot.backToSignIn')}
        </Link>
      </Typography>
    </div>
  )
}
