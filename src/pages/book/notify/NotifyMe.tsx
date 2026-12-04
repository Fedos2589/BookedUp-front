import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RiTelegramLine, RiWhatsappLine } from '@remixicon/react'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import type {
  PublicBookingControllerBusiness200Channels,
  PublicBookingControllerManaged200Notifications,
} from '@/api/generated.schemas'
import {
  getPublicBookingControllerBusinessQueryKey,
  getPublicBookingControllerManagedQueryOptions,
  usePublicBookingControllerTelegramLink,
  usePublicBookingControllerTelegramOff,
  usePublicBookingControllerWhatsappOff,
  usePublicBookingControllerWhatsappOn,
} from '@/api/public-booking/public-booking'
import { ApiError } from '@/apiFetch'
import { currentLanguage } from '@/language'
import { pushSupport } from '@/pwa/push'
import { ChannelRow } from '@/notify/ChannelRow'
import { EmailRow } from './EmailRow'
import { PushRow } from './PushRow'
import styles from './NotifyMe.module.scss'

type Props = {
  slug: string
  token: string
  channels: PublicBookingControllerBusiness200Channels
  notifications: PublicBookingControllerManaged200Notifications
  // The VAPID key push subscribes with; null when the back has push off.
  pushKey: string | null
  // The client card's number, masked: the label of the WhatsApp button.
  // The back doesn't send it to the booking pages yet: then just «WhatsApp».
  phone?: string
}

// «Get a reminder»: a row per channel the business has on, for this booking.
export function NotifyMe({
  slug,
  token,
  channels,
  notifications,
  pushKey,
  phone,
}: Props) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const [locked, setLocked] = useState(false)
  const [failed, setFailed] = useState(false)
  // A link was given out and the channel is not off again: «Cancel» hides the
  // link, but the bot may still be started from the tab that is already open.
  const [telegramAsked, setTelegramAsked] = useState(false)
  const locale = currentLanguage(i18n.language)

  // fetchQuery, not refetch/invalidate: those skip a query nobody watches or
  // one that is disabled, and the parent may keep it so until the first switch.
  const refetchBooking = () =>
    queryClient
      .fetchQuery({
        ...getPublicBookingControllerManagedQueryOptions(token),
        staleTime: 0,
      })
      .catch(() => undefined)

  // 409: the booking can't change any more; 404 channelOff: the business
  // turned the channel off since the page was loaded, so ask for it again.
  // Anything else (no network, 5xx, another 404) is a plain failure.
  const onError = (error: unknown) => {
    const body =
      error instanceof ApiError ? (error.body as { code?: string }) : null
    if (error instanceof ApiError && error.status === 409) setLocked(true)
    else if (
      error instanceof ApiError &&
      error.status === 404 &&
      body?.code === 'channelOff'
    )
      void queryClient.refetchQueries({
        queryKey: getPublicBookingControllerBusinessQueryKey(slug),
      })
    else setFailed(true)
  }
  const mutation = { onMutate: () => setFailed(false), onError }
  // A telegram-link answer changes nothing on the booking: no refetch after it.
  const telegram = usePublicBookingControllerTelegramLink({
    mutation: { ...mutation, onSuccess: () => setTelegramAsked(true) },
  })
  const telegramSwitch = useRef<HTMLButtonElement>(null)
  const rowMutation = { ...mutation, onSettled: refetchBooking }
  const rowOptions = { mutation: rowMutation }
  const telegramOff = usePublicBookingControllerTelegramOff(rowOptions)
  const whatsappOn = usePublicBookingControllerWhatsappOn(rowOptions)
  const whatsappOff = usePublicBookingControllerWhatsappOff(rowOptions)

  // Back from Telegram (the tab is visible again): the bot may have connected.
  // Only once a link was given out; window focus covers the rest.
  const onVisible = useEffectEvent(() => {
    if (document.visibilityState === 'visible') void refetchBooking()
  })
  useEffect(() => {
    if (!telegramAsked) return
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [telegramAsked])

  // Push counts only where its row can show: a key and a browser that can.
  const pushShown = channels.push && pushKey !== null && pushSupport() !== 'no'
  if (!channels.telegram && !channels.whatsapp && !pushShown && !channels.email)
    return null

  return (
    <section className={styles.block}>
      <Typography variant="h5" component="h2">
        {t('notify.title')}
      </Typography>
      {!locked && (
        <ul className={styles.list}>
          {channels.telegram && (
            <ChannelRow
              icon={<RiTelegramLine size={20} />}
              label={t('notify.telegram')}
              on={notifications.telegram}
              switchRef={telegramSwitch}
              // The link is offered and the bot has not confirmed yet: waiting.
              pending={
                telegram.isPending ||
                telegramOff.isPending ||
                (!notifications.telegram && !!telegram.data)
              }
              onTurnOn={() => {
                telegramOff.reset()
                telegram.mutate({ token, data: { locale } })
              }}
              onTurnOff={() => {
                // The old link's token is spent: never offer it again.
                telegram.reset()
                setTelegramAsked(false)
                telegramOff.mutate({ token })
              }}
            >
              {/* A link the client taps: window.open after the answer is blocked
                by iOS Safari, which only allows it inside the tap itself. */}
              {telegram.data && (
                <div className={styles.telegramWait}>
                  <Button
                    href={telegram.data.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="solid"
                    colorScheme="blue"
                    fullWidth
                  >
                    {t('notify.openTelegram')}
                  </Button>
                  <Button
                    variant="ghost"
                    colorScheme="grey"
                    fullWidth
                    onClick={() => {
                      telegram.reset()
                      // The button that had the focus goes away with the link.
                      telegramSwitch.current?.focus()
                    }}
                  >
                    {t('common.cancel')}
                  </Button>
                </div>
              )}
            </ChannelRow>
          )}
          {channels.whatsapp && (
            <ChannelRow
              icon={<RiWhatsappLine size={20} />}
              label={
                phone
                  ? t('notify.whatsapp', { phone })
                  : t('notify.whatsappPlain')
              }
              note={t('notify.whatsappNote')}
              on={notifications.whatsapp}
              pending={whatsappOn.isPending || whatsappOff.isPending}
              onTurnOn={() => whatsappOn.mutate({ token, data: { locale } })}
              onTurnOff={() => whatsappOff.mutate({ token })}
            />
          )}
          {pushShown && pushKey && (
            <PushRow
              token={token}
              locale={locale}
              pushKey={pushKey}
              endpoints={notifications.push}
              mutation={rowMutation}
            />
          )}
          {channels.email && (
            <EmailRow
              token={token}
              locale={locale}
              email={notifications.email}
              mutation={rowMutation}
            />
          )}
        </ul>
      )}
      {failed && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('notify.failed')}
        </Typography>
      )}
      {locked && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('notify.locked')}
        </Typography>
      )}
    </section>
  )
}
