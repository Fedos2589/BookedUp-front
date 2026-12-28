import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import {
  getMeControllerMeQueryKey,
  useMeControllerResendVerification,
} from '@/api/account/account'
import { ApiError } from '@/apiFetch'
import { ChangeEmail } from './ChangeEmail'
import styles from './EmailBanner.module.scss'
import { ResendEmailButton } from './ResendEmailButton'

// Above every cabinet page while the address is not confirmed. It doesn't say
// a letter was sent: accounts made before the confirmation never got one.
export function EmailBanner({ email }: { email: string }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  // A 204 also answers for an address already confirmed elsewhere: nothing was
  // sent then, and reading /me again takes the banner away.
  const send = useMeControllerResendVerification({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({
          queryKey: getMeControllerMeQueryKey(),
        }),
    },
  })
  // The address just typed here: the back is mailing it. Not `email`, which is
  // still the old one when /me could not be read after the change.
  const [changedTo, setChangedTo] = useState<string>()
  const changedRef = useRef<HTMLSpanElement>(null)
  const sentAt = send.isSuccess ? send.submittedAt : 0
  const tooOften = send.error instanceof ApiError && send.error.status === 429

  return (
    <div
      className={styles.banner}
      role="region"
      data-banner="email"
      aria-label={t('account.emailBanner.label')}
    >
      <Typography variant="t2" className={styles.text}>
        {t('account.emailBanner.text', { email })}
      </Typography>
      <ResendEmailButton
        key={sentAt}
        sentAt={sentAt}
        loading={send.isPending}
        onClick={() => {
          setChangedTo(undefined)
          send.mutate()
        }}
      />
      <ChangeEmail
        email={email}
        changedRef={changedRef}
        onOpen={() => setChangedTo(undefined)}
        onChanged={(next) => {
          // «Sent» was about the old address.
          send.reset()
          setChangedTo(next)
        }}
      />
      {changedTo && (
        <Typography
          ref={changedRef}
          variant="t3"
          tabIndex={-1}
          className={styles.changed}
        >
          {t('account.emailBanner.changed', { email: changedTo })}
        </Typography>
      )}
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
