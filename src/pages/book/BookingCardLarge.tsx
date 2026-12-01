import { RiArrowRightSLine } from '@remixicon/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import styles from './BookingCardLarge.module.scss'

type Props = {
  day: string
  time: string
  who?: string
  status?: ReactNode
  footer?: ReactNode
  href?: string
}

// The booking made, large: the day, the time big, who under it. With `href` the
// whole card is the link to the booking's page and its footer ends in «Open».
export function BookingCardLarge({
  day,
  time,
  who,
  status,
  footer,
  href,
}: Props) {
  const { t } = useTranslation()
  const body = (
    <>
      <div className={styles.head}>
        <div className={styles.when}>
          <Typography variant="h4">{day}</Typography>
          <Typography variant="h2">{time}</Typography>
          {who && (
            <Typography variant="t2" color="grey-500">
              {who}
            </Typography>
          )}
        </div>
        {status}
      </div>
      {(footer || href) && (
        <div className={styles.footer}>
          <Typography variant="t3" color="grey-500">
            {footer}
          </Typography>
          {href && (
            <Typography variant="t3" color="blue-300" className={styles.open}>
              {t('booking.openBooking')}
              <RiArrowRightSLine size={16} aria-hidden />
            </Typography>
          )}
        </div>
      )}
    </>
  )
  return href ? (
    <a className={styles.card} href={href}>
      {body}
    </a>
  ) : (
    <div className={styles.card}>{body}</div>
  )
}
