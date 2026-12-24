import { Navigate } from '@tanstack/react-router'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { BookingLinkCard } from '@/business/BookingLinkCard'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import { timeIn, zoneNameIn } from '@/dates'
import { LegalLinks } from '@/legal/LegalLinks'
import { useNow } from '@/useNow'
import { CannotChange } from './CannotChange'
import { ContactsSettings } from './ContactsSettings'
import { ReminderTimes } from './ReminderTimes'
import styles from './SettingsPage.module.scss'

// What the business is set up with. The facts (name, booking page, time zone)
// come with GET /me and are read-only; the reminder times are edited here.
// The owner's and the admins' page, not a master's (roles.ts).
export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()
  const now = useNow()
  const legalId = useId()

  // The navigation has no link here for this role; an address typed by hand
  // lands on the dashboard.
  if (!roleCan(business.role, 'viewSettings'))
    return <Navigate to="/today" replace />

  const localTime = timeIn(now, business.timeZone)

  return (
    <main className={styles.page}>
      <Typography variant="h3" component="h1">
        {t('settings.title')}
      </Typography>
      <BookingLinkCard slug={business.slug} />
      <dl className={styles.fields}>
        <div className={styles.field}>
          <Typography variant="t3" component="dt" color="grey-500">
            {t('settings.name')}
          </Typography>
          <dd className={styles.value}>
            <Typography variant="t2">{business.name}</Typography>
            <CannotChange />
          </dd>
        </div>
        <div className={styles.field}>
          <Typography variant="t3" component="dt" color="grey-500">
            {t('settings.timeZone')}
          </Typography>
          <dd className={styles.value}>
            <Typography variant="t2">
              {zoneNameIn(business.timeZone, i18n.language, now) ??
                business.timeZone}
            </Typography>
            {localTime && (
              <Typography variant="t3" color="grey-500">
                {t('settings.localTime', { time: localTime })}
              </Typography>
            )}
            <CannotChange />
          </dd>
        </div>
      </dl>
      <ContactsSettings />
      <ReminderTimes />
      <section className={styles.section} aria-labelledby={legalId}>
        <Typography variant="h5" component="h2" id={legalId}>
          {t('legal.title')}
        </Typography>
        <LegalLinks className={styles.links} />
      </section>
    </main>
  )
}
