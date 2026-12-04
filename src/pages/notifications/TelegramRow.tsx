import { RiTelegramLine } from '@remixicon/react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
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
  const off = useMyNotificationsControllerTelegramOff({
    // The old link's token is spent: never offer it again.
    mutation: { onSuccess: () => link.reset(), onSettled: onChanged },
  })

  return (
    <>
      <ChannelRow
        icon={<RiTelegramLine size={20} />}
        label={t('notify.telegram')}
        on={connected}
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
            <Typography variant="t2">
              <a
                className={styles.link}
                href={link.data.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('notify.openTelegram')}
              </a>
            </Typography>
            <Button
              size="small"
              variant="ghost"
              colorScheme="blue"
              onClick={() => link.reset()}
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
