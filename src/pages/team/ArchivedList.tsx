import { useTranslation } from 'react-i18next'
import { Avatar } from 'ted-ui/Avatar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useStaffControllerUpdate } from '@/api/staff/staff'
import { PaymentRefusal } from '@/billing/PaymentRefusal'
import { paymentRequiredCode } from '@/billing/paymentRequired'
import { useCurrentBusiness } from '@/business/currentBusiness'
import styles from './Team.module.scss'
import { changeErrorText, useReloadTeam } from './teamChanges'
import type { Staff } from './teamRows'

// The masters who were archived, and the way back. Its error stays here, next
// to the button that was refused: the plan may have no room left.
export function ArchivedList({
  schedules,
  mayRestore,
}: {
  schedules: Staff[]
  mayRestore: (schedule: Staff) => boolean
}) {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const reload = useReloadTeam()
  const restore = useStaffControllerUpdate({
    mutation: { onSettled: reload },
  })

  if (schedules.length === 0) return null

  return (
    <section className={styles.archive}>
      <Typography variant="h5" component="h2" id="team-archive">
        {t('team.archive.heading')}
      </Typography>
      {paymentRequiredCode(restore.error) ? (
        <PaymentRefusal error={restore.error} />
      ) : (
        restore.error && (
          <Typography variant="t4" color="red-300" role="alert">
            {changeErrorText(t, restore.error)}
          </Typography>
        )
      )}
      <ul className={styles.list} aria-labelledby="team-archive">
        {schedules.map((schedule) => (
          <li key={schedule.id} className={styles.row}>
            <Avatar
              size="40"
              initials={schedule.name.slice(0, 1).toUpperCase()}
            />
            <div className={styles.who}>
              <Typography variant="t1">{schedule.name}</Typography>
            </div>
            <div className={styles.actions}>
              {mayRestore(schedule) && (
                <Button
                  variant="solid"
                  colorScheme="outline"
                  size="small"
                  disabled={restore.isPending}
                  loading={
                    restore.isPending &&
                    restore.variables.staffId === schedule.id
                  }
                  onClick={() =>
                    restore.mutate({
                      businessId: business.id,
                      staffId: schedule.id,
                      data: { archived: false },
                    })
                  }
                >
                  {t('team.archive.restore')}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
