import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import styles from './BookingPage.module.scss'

// An address with no business behind it. No way into the cabinet from here:
// the visitor is a client.
export function NoSuchPage() {
  const { t } = useTranslation()
  return (
    <main className={`${styles.page} ${styles.message}`}>
      <Typography variant="h3" component="h1">
        {t('booking.noSuchPage')}
      </Typography>
      <Typography variant="t2" color="grey-500" component="p">
        {t('booking.noSuchPageHint')}
      </Typography>
    </main>
  )
}
