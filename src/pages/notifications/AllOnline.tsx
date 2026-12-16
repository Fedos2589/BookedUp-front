import { useQueryClient } from '@tanstack/react-query'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Switch } from 'ted-ui/Switch'
import { toast } from 'ted-ui/Toast/Toast'
import { Typography } from 'ted-ui/Typography'

import {
  getMyBusinessNotificationsControllerGetQueryKey,
  useMyBusinessNotificationsControllerGet,
  useMyBusinessNotificationsControllerSet,
} from '@/api/notifications/notifications'
import { useCurrentBusiness } from '@/business/currentBusiness'
import styles from './Notifications.module.scss'

// «Tell me about every online booking of this business», for the owner and
// the admins. The back answers null to a master: nothing to show.
export function AllOnline() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const queryClient = useQueryClient()
  const hintId = useId()
  const current = useMyBusinessNotificationsControllerGet(business.id)
  const save = useMyBusinessNotificationsControllerSet({
    mutation: {
      onSuccess: () => toast(t('notify.saved')),
      onSettled: () =>
        queryClient.invalidateQueries({
          queryKey: getMyBusinessNotificationsControllerGetQueryKey(
            business.id,
          ),
        }),
    },
  })

  if (current.isError)
    return (
      <Typography variant="t4" color="red-300" role="alert">
        {t('notifications.loadFailed')}
      </Typography>
    )
  if (current.data?.allOnline == null) return null
  const checked = save.isPending
    ? save.variables.data.allOnline
    : current.data.allOnline

  return (
    <section className={styles.section}>
      <Typography variant="h5" component="h2">
        {t('notifications.about')}
      </Typography>
      <Switch
        label={t('notifications.allOnline')}
        checked={checked}
        pending={save.isPending}
        onCheckedChange={(allOnline) =>
          save.mutate({ businessId: business.id, data: { allOnline } })
        }
        aria-describedby={hintId}
      />
      <Typography variant="t3" color="grey-500" id={hintId}>
        {t('notifications.allOnlineHint')}
      </Typography>
      {save.isError && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('notify.failed')}
        </Typography>
      )}
    </section>
  )
}
