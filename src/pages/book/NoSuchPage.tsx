import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import styles from './BookingPage.module.scss'
import { BookScreen } from './BookScreen'

// An address with no business behind it. No way into the cabinet from here:
// the visitor is a client.
export function NoSuchPage() {
  const { t } = useTranslation()
  return (
    <BookScreen className={styles.message}>
      <Typography variant="h3" component="h1">
        {t('booking.noSuchPage')}
      </Typography>
      <Typography variant="t2" color="grey-500" component="p">
        {t('booking.noSuchPageHint')}
      </Typography>
    </BookScreen>
  )
}
