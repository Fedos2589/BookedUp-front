import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { ShareLink } from '@/share/ShareLink'

import styles from './BookingLinkCard.module.scss'

// The business's public booking page: its address and «Copy link» / «Share».
export function BookingLinkCard({ slug }: { slug: string }) {
  const { t } = useTranslation()
  const path = `/book/${slug}`
  return (
    <section id="booking-link" className={styles.card}>
      <Typography variant="h5" component="h2">
        {t('bookingLink.title')}
      </Typography>
      <Typography variant="t2" className={styles.address}>
        {`${location.host}${path}`}
      </Typography>
      <ShareLink
        url={`${location.origin}${path}`}
        label={t('bookingLink.title')}
      />
    </section>
  )
}
