import { RiArrowRightSLine } from '@remixicon/react'
import { Typography } from 'ted-ui/Typography'

import styles from './BookingCard.module.scss'

type Props = { title: string; subtitle?: string; href?: string }

// A booking at a glance: when in bold, who/what under it. With `href` the whole
// card is the link to the booking's page and ends in a chevron.
export function BookingCard({ title, subtitle, href }: Props) {
  const body = (
    <>
      <span className={styles.text}>
        <Typography variant="h5">{title}</Typography>
        {subtitle && (
          <Typography variant="t3" color="grey-500">
            {subtitle}
          </Typography>
        )}
      </span>
      {href && <RiArrowRightSLine className={styles.chevron} aria-hidden />}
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
