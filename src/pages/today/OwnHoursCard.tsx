import { RiSettings3Line } from '@remixicon/react'
import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import styles from './SetupSteps.module.scss'

// A master whose own hours are empty: nobody can book them yet.
export function OwnHoursCard() {
  const { t } = useTranslation()
  return (
    <section className={styles.card}>
      <Typography variant="t1">{t('today.setup.ownHours')}</Typography>
      <Button
        variant="ghost"
        colorScheme="blue"
        nativeButton={false}
        render={<Link to="/schedule" />}
      >
        <RiSettings3Line size={16} aria-hidden />
        {t('today.setup.days')}
      </Button>
    </section>
  )
}
