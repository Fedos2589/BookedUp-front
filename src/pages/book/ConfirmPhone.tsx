import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import {
  getClientSessionControllerStatusQueryKey,
  useClientSessionControllerStart,
  useClientSessionControllerStatus,
} from '@/api/client-session/client-session'
import { ApiError } from '@/apiFetch'
import { currentLanguage } from '@/language'
import { ContactLinks } from './ContactLinks'
import { type Contacts, hasContacts } from './contacts'
import styles from './ConfirmPhone.module.scss'

const POLL_MS = 2000
// The back's LOGIN_TTL_MS (client-cookies.ts); the answer doesn't carry it.
const LOGIN_MINUTES = 10

// The client confirms their phone in the Telegram bot: a login is started, the
// page gives a link to the bot and polls until the bot answers. `confirmed`
// means the back has set the session cookie; the parent then asks for the phone.
export function ConfirmPhone({
  onConfirmed,
  contacts,
  onCancel,
}: {
  // Asks the parent for the session; false: the bot said yes, the session isn't there.
  onConfirmed: () => Promise<boolean>
  // Where the client goes if Telegram turns off under them.
  contacts?: Contacts
  // Stops the waiting and returns to the form. Without it (a page that is
  // only this confirmation) there is nowhere to return to, so no button.
  onCancel?: () => void
}) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const locale = currentLanguage(i18n.language)

  // The messages' language is the one the login starts with. The old answer
  // (`expired`) must not be read as the new login's.
  const start = useClientSessionControllerStart({
    mutation: {
      onMutate: () =>
        queryClient.removeQueries({
          queryKey: getClientSessionControllerStatusQueryKey(),
        }),
    },
  })
  const [lost, setLost] = useState(false)
  const begin = () => {
    setLost(false)
    start.mutate({ data: { locale } })
  }

  const asked = useRef(false)
  const askOnce = useEffectEvent(() => {
    if (asked.current) return
    asked.current = true
    begin()
  })
  useEffect(() => askOnce(), [])

  // Polls while pending (TanStack pauses it in a hidden tab; coming back asks
  // once more). Only this login's answer counts: an old one cached under the
  // same key is not read before the new login has started.
  const status = useClientSessionControllerStatus({
    query: {
      enabled: start.isSuccess,
      gcTime: 0,
      refetchInterval: (query) =>
        query.state.data?.status === 'pending' ? POLL_MS : false,
    },
  })
  const answer = start.isSuccess ? status.data?.status : undefined

  const confirmed = answer === 'confirmed'
  const confirm = useEffectEvent(() => onConfirmed().then((ok) => setLost(!ok)))
  useEffect(() => {
    if (confirmed) void confirm()
  }, [confirmed])

  // The link is where the client goes next: focus moves to it when it appears.
  const link = useRef<HTMLAnchorElement>(null)
  useEffect(() => link.current?.focus(), [start.data])

  // The way back to the form, in every state of the wait.
  const cancelButton = onCancel && (
    <Button
      type="button"
      variant="ghost"
      colorScheme="grey"
      size="large"
      fullWidth
      onClick={onCancel}
    >
      {t('common.cancel')}
    </Button>
  )

  if (start.isError) {
    const { status: code, body } =
      start.error instanceof ApiError
        ? start.error
        : { status: 0, body: undefined }
    if (code === 404 && (body as { code?: string })?.code === 'channelOff')
      return (
        <>
          <Typography role="alert">
            {t(
              hasContacts(contacts)
                ? 'booking.confirm.channelOffContacts'
                : 'booking.confirm.channelOff',
            )}
          </Typography>
          <ContactLinks contacts={contacts} />
          {onCancel && <ActionBar flush>{cancelButton}</ActionBar>}
        </>
      )
  }

  const expired = answer === 'expired'
  if (start.isError || status.isError || expired || lost) {
    const tooMany =
      start.error instanceof ApiError && start.error.status === 429
    return (
      <>
        <div className={styles.block}>
          <Typography role="alert">
            {t(
              tooMany
                ? 'booking.tooManyAttempts'
                : expired
                  ? 'booking.confirm.expired'
                  : 'booking.confirm.failed',
            )}
          </Typography>
        </div>
        <ActionBar row flush>
          <Button
            type="button"
            fullWidth
            size="large"
            colorScheme="blue"
            onClick={begin}
          >
            {t('common.tryAgain')}
          </Button>
          {cancelButton}
        </ActionBar>
      </>
    )
  }

  return (
    <>
      <div className={styles.block}>
        <Typography component="ol" variant="t3" className={styles.steps}>
          <li>{t('booking.confirm.step1')}</li>
          <li>{t('booking.confirm.step2')}</li>
          <li>{t('booking.confirm.step3')}</li>
        </Typography>
        <Typography variant="t3" color="grey-500">
          {t('booking.confirm.continues')}
        </Typography>
        {start.data?.code && (
          <>
            <Typography variant="h2" component="p">
              {start.data.code}
            </Typography>
            <Typography variant="t3" color="grey-500">
              {t('booking.confirm.code')}
            </Typography>
          </>
        )}
        <Typography variant="t3" color="grey-500">
          {t('booking.confirm.lifetime', { count: LOGIN_MINUTES })}
        </Typography>
        <div className={styles.waiting} role="status">
          <Spinner size="small" />
          <Typography variant="t3">{t('booking.confirm.waiting')}</Typography>
        </div>
      </div>
      {/* A link the client taps: window.open after the answer is blocked by iOS
        Safari, which only allows it inside the tap itself. */}
      {start.data && (
        <ActionBar row flush>
          <Button
            ref={link}
            href={start.data.url}
            target="_blank"
            rel="noopener noreferrer"
            colorScheme="blue"
            size="large"
            fullWidth
          >
            {t('notify.openTelegram')}
          </Button>
          {cancelButton}
        </ActionBar>
      )}
    </>
  )
}
