import { useTranslation } from 'react-i18next'
import { Avatar } from 'ted-ui/Avatar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { PaymentRefusal } from '@/billing/PaymentRefusal'
import { paymentRequiredCode } from '@/billing/paymentRequired'
import styles from './Team.module.scss'
import { changeErrorText } from './teamChanges'
import type { Staff } from './teamRows'

// The masters who were archived, and the way back. The mutation is the list's
// (one change at a time), its error is said here, next to the button that was
// refused: the plan may have no room left.
export function ArchivedList({
  schedules,
  mayRestore,
  restoring,
  disabled,
  error,
  onRestore,
}: {
  schedules: Staff[]
  mayRestore: (schedule: Staff) => boolean
  // The id of the one on its way back.
  restoring?: string
  disabled: boolean
  error: unknown
  onRestore: (schedule: Staff) => void
}) {
  const { t } = useTranslation()

  if (schedules.length === 0) return null

  return (
    <section className={styles.archive}>
      <Typography variant="h5" component="h2" id="team-archive">
        {t('team.archive.heading')}
      </Typography>
      {paymentRequiredCode(error) ? (
        <PaymentRefusal error={error} />
      ) : (
        !!error && (
          <Typography variant="t4" color="red-300" role="alert">
            {changeErrorText(t, error)}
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
                  disabled={disabled}
                  loading={restoring === schedule.id}
                  onClick={() => onRestore(schedule)}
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
