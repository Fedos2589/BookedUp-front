import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { useMeControllerResendVerification } from '@/api/account/account'
import { ApiError } from '@/apiFetch'
import { ChangeEmail } from './ChangeEmail'
import styles from './EmailBanner.module.scss'
import { ResendEmailButton } from './ResendEmailButton'

// Above every cabinet page while the address is not confirmed. It doesn't say
// a letter was sent: accounts made before the confirmation never got one.
export function EmailBanner({ email }: { email: string }) {
  const { t } = useTranslation()
  const send = useMeControllerResendVerification()
  const sentAt = send.isSuccess ? send.submittedAt : 0
  const tooOften = send.error instanceof ApiError && send.error.status === 429

  return (
    <div
      className={styles.banner}
      role="region"
      aria-label={t('account.emailBanner.label')}
    >
      <Typography variant="t2" className={styles.text}>
        {t('account.emailBanner.text', { email })}
      </Typography>
      <ResendEmailButton
        key={sentAt}
        sentAt={sentAt}
        loading={send.isPending}
        onClick={() => send.mutate()}
      />
      <ChangeEmail />
      {send.isSuccess && (
        <Typography variant="t3" color="grey-500" role="status">
          {t('account.emailBanner.sent')}
        </Typography>
      )}
      {send.isError && (
        <Typography variant="t3" color="red-300" role="alert">
          {t(tooOften ? 'account.emailBanner.tooOften' : 'auth.failed')}
        </Typography>
      )}
    </div>
  )
}
