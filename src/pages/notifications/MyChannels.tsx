import { useQueryClient } from '@tanstack/react-query'
import { RiMailLine } from '@remixicon/react'
import { useTranslation } from 'react-i18next'
import { toast } from 'ted-ui/Toast/Toast'
import { Typography } from 'ted-ui/Typography'

import type { MyNotificationsControllerGet200 } from '@/api/generated.schemas'
import {
  getMyNotificationsControllerGetQueryKey,
  useMyNotificationsControllerSet,
} from '@/api/notifications/notifications'
import { ChannelRow } from '@/notify/ChannelRow'
import styles from './Notifications.module.scss'
import { PushRow } from './PushRow'
import { TelegramRow } from './TelegramRow'

type Props = {
  mine: MyNotificationsControllerGet200
  // The account's email, where the email channel goes.
  address: string
  // Not confirmed: the back sends no letters there.
  confirmEmail: boolean
}

// The member's own channels, only those the back has on.
export function MyChannels({ mine, address, confirmEmail }: Props) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const reload = () =>
    queryClient.invalidateQueries({
      queryKey: getMyNotificationsControllerGetQueryKey(),
    })
  const setEmail = useMyNotificationsControllerSet({
    mutation: { onSuccess: () => toast(t('notify.saved')), onSettled: reload },
  })
  const email = setEmail.isPending ? setEmail.variables.data.email : mine.email
  const { available } = mine

  return (
    <section className={styles.section}>
      <Typography variant="h5" component="h2">
        {t('notifications.channels')}
      </Typography>
      <ul className={styles.list}>
        {available.email && (
          <ChannelRow
            icon={<RiMailLine size={20} />}
            label={t('notify.email')}
            address={address}
            note={confirmEmail ? t('notify.confirmEmail') : undefined}
            on={email}
            pending={setEmail.isPending}
            onTurnOn={() => setEmail.mutate({ data: { email: true } })}
            onTurnOff={() => setEmail.mutate({ data: { email: false } })}
          />
        )}
        {available.telegram && (
          <TelegramRow connected={mine.telegram} onChanged={reload} />
        )}
        {available.push && mine.pushKey !== null && (
          <PushRow
            pushKey={mine.pushKey}
            endpoints={mine.push}
            onChanged={reload}
          />
        )}
      </ul>
      {setEmail.isError && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('notify.failed')}
        </Typography>
      )}
    </section>
  )
}
