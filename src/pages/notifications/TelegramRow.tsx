import { RiTelegramLine } from '@remixicon/react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { toast } from 'ted-ui/Toast/Toast'
import { Typography } from 'ted-ui/Typography'

import {
  useMyNotificationsControllerTelegramOff,
  useTelegramLinkControllerLink,
} from '@/api/notifications/notifications'
import { ChannelRow } from '@/notify/ChannelRow'
import styles from './Notifications.module.scss'

type Props = { connected: boolean; onChanged: () => void }

// Telegram: «Connect» asks for the deep link and offers it as a link to tap
// (window.open after the answer is blocked on iOS Safari); the switch waits
// until the bot confirms, «Cancel» gives up. Back from the bot, the query's
// own refetch on window focus brings the new state.
export function TelegramRow({ connected, onChanged }: Props) {
  const { t } = useTranslation()
  const link = useTelegramLinkControllerLink()
  const switchRef = useRef<HTMLButtonElement>(null)
  const off = useMyNotificationsControllerTelegramOff({
    // The old link's token is spent: never offer it again.
    mutation: {
      onSuccess: () => {
        link.reset()
        toast(t('notify.saved'))
      },
      onSettled: onChanged,
    },
  })

  return (
    <>
      <ChannelRow
        icon={<RiTelegramLine size={20} />}
        label={t('notify.telegram')}
        on={connected}
        note={connected ? undefined : t('notify.telegramHint')}
        switchRef={switchRef}
        // The link is offered and the bot has not confirmed yet: waiting.
        pending={link.isPending || off.isPending || (!connected && !!link.data)}
        onTurnOn={() => {
          off.reset()
          link.mutate()
        }}
        onTurnOff={() => {
          link.reset()
          off.mutate()
        }}
      >
        {link.data && (
          <div className={styles.wait}>
            <Button
              size="small"
              href={link.data.url}
              target="_blank"
              rel="noopener noreferrer"
              variant="solid"
              colorScheme="blue"
            >
              {t('notify.openTelegram')}
            </Button>
            <Button
              size="small"
              variant="ghost"
              colorScheme="grey"
              onClick={() => {
                link.reset()
                // The button that had the focus goes away with the link.
                switchRef.current?.focus()
              }}
            >
              {t('common.cancel')}
            </Button>
          </div>
        )}
      </ChannelRow>
      {(link.isError || off.isError) && (
        <li className={styles.error}>
          <Typography variant="t4" color="red-300" role="alert">
            {t('notify.failed')}
          </Typography>
        </li>
      )}
    </>
  )
}
