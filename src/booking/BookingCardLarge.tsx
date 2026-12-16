import type { ReactNode } from 'react'
import { Typography } from 'ted-ui/Typography'

import styles from './BookingCardLarge.module.scss'

type Props = {
  day: string
  time: string
  who?: string
  status?: ReactNode
  footer?: ReactNode
}

// The booking made, large: the day, the time big, who under it.
export function BookingCardLarge({ day, time, who, status, footer }: Props) {
  return (
    <div className={styles.card}>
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
      {footer && (
        <div className={styles.footer}>
          <Typography variant="t3" color="grey-500">
            {footer}
          </Typography>
        </div>
      )}
    </div>
  )
}
