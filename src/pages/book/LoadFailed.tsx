import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import styles from './BookingPage.module.scss'
import { BookScreen } from './BookScreen'

// The business or its free times could not be loaded (not a 404: that is
// NoSuchPage).
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <BookScreen className={styles.message}>
      <Typography variant="h3" component="h1">
        {t('booking.loadFailed')}
      </Typography>
      <Button variant="solid" colorScheme="blue" onClick={onRetry}>
        {t('common.tryAgain')}
      </Button>
    </BookScreen>
  )
}
