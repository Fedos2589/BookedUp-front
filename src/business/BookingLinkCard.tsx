import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { ShareLink } from '@/share/ShareLink'

import styles from './BookingLinkCard.module.scss'

// The business's public booking page: its address and «Copy link» / «Share».
export function BookingLinkCard({
  slug,
  copyRef,
  compact,
}: {
  slug: string
  copyRef?: Ref<HTMLButtonElement>
  // A line on a page that has other things to do, not a card of its own.
  compact?: boolean
}) {
  const { t } = useTranslation()
  const path = `/book/${slug}`
  return (
    <section className={compact ? styles.compact : styles.card}>
      <Typography variant="h5" component="h2">
        {t('bookingLink.title')}
      </Typography>
      <Typography variant="t2" className={styles.address}>
        {`${location.host}${path}`}
      </Typography>
      <ShareLink
        url={`${location.origin}${path}`}
        label={t('bookingLink.title')}
        copyRef={copyRef}
        compact={compact}
      />
    </section>
  )
}
