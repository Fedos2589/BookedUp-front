import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'

import { useResendCountdown } from '@/pages/auth/useResendCountdown'

// Waits a minute after a send. The banner remounts it (key) for every send,
// which restarts the wait; `sentAt` 0 is «nothing sent».
export function ResendEmailButton({
  sentAt,
  loading,
  onClick,
}: {
  sentAt: number
  loading: boolean
  onClick: () => void
}) {
  const { t } = useTranslation()
  const left = useResendCountdown(sentAt)

  return (
    <Button
      type="button"
      variant="ghost"
      colorScheme="black"
      disabled={left > 0}
      loading={loading}
      onClick={onClick}
    >
      {left > 0
        ? t('account.emailBanner.sendAgainIn', { seconds: left })
        : t('account.emailBanner.send')}
    </Button>
  )
}
