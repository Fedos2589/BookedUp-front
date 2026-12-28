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
import { EmailChangedNote } from './EmailChangedNote'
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
  // The address the letter was asked for: what was answered about another one
  // (changed since, here or on the page) is not said.
  const [sentFor, setSentFor] = useState<string>()
  const changedRef = useRef<HTMLSpanElement>(null)
  const current = sentFor === email
  const sent = current && send.isSuccess
  const sentAt = sent ? send.submittedAt : 0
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
          setSentFor(email)
          send.mutate()
        }}
      />
      <ChangeEmail
        email={email}
        changedRef={changedRef}
        onOpen={() => setChangedTo(undefined)}
        onChanged={setChangedTo}
      />
      {changedTo?.toLowerCase() === email && (
        <EmailChangedNote ref={changedRef} email={email} sending />
      )}
      {sent && (
        <Typography variant="t3" color="grey-500" role="status">
          {t('account.emailBanner.sent')}
        </Typography>
      )}
      {current && send.isError && (
        <Typography variant="t3" color="red-300" role="alert">
          {t(tooOften ? 'account.emailBanner.tooOften' : 'auth.failed')}
        </Typography>
      )}
    </div>
  )
}
