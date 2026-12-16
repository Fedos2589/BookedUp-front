import { useTranslation } from 'react-i18next'
import { RiCheckLine } from '@remixicon/react'
import { Link } from '@tanstack/react-router'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import styles from './SetupSteps.module.scss'

// What is left before clients can book, in the order to do it. The last step
// (send the link) is only a pointer: the link itself comes back with the free time.
export function SetupSteps({
  hasMaster,
  hasPhone,
}: {
  hasMaster: boolean
  hasPhone: boolean
}) {
  const { t } = useTranslation()
  const steps = [
    { key: 'master', to: '/team', done: hasMaster },
    { key: 'days', to: '/schedule', done: false },
    { key: 'phone', to: '/settings', done: hasPhone },
  ] as const
  return (
    <section className={styles.card}>
      <Typography variant="h5" component="h2" id="setup-title">
        {t('today.setup.title')}
      </Typography>
      <ol className={styles.list} aria-labelledby="setup-title">
        {steps.map(({ key, to, done }) => (
          <li key={key} className={styles.step}>
            {done && (
              <RiCheckLine
                size={20}
                role="img"
                aria-label={t('today.setup.done')}
              />
            )}
            <Button
              variant="ghost"
              colorScheme="blue"
              nativeButton={false}
              render={<Link to={to} />}
            >
              {t(`today.setup.${key}`)}
            </Button>
          </li>
        ))}
        <li className={styles.step}>
          <Typography variant="t2" color="grey-400">
            {t('today.setup.send')}
          </Typography>
        </li>
      </ol>
    </section>
  )
}
