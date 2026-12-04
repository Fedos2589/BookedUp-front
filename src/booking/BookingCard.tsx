import { RiArrowRightSLine } from '@remixicon/react'
import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { Typography } from 'ted-ui/Typography'

import styles from './BookingCard.module.scss'

type Props = {
  title: string
  subtitle?: ReactNode
  // Shown at the end of the card, before the chevron (a status `Tag`).
  status?: ReactNode
  href?: string
  // A router link (`<Link to=… />`) to be the card: no page reload.
  render?: ReactElement<{ className?: string; children?: ReactNode }>
}

// A booking at a glance: when in bold, who/what under it. With `href` the whole
// card is the link to the booking's page and ends in a chevron; `render` does
// the same through the router.
export function BookingCard({ title, subtitle, status, href, render }: Props) {
  const body = (
    <>
      <span className={styles.text}>
        <Typography variant="h5" className={styles.title}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="t3" color="grey-500">
            {subtitle}
          </Typography>
        )}
      </span>
      {status}
      {(href || render) && (
        <RiArrowRightSLine className={styles.chevron} aria-hidden />
      )}
    </>
  )
  if (render)
    return cloneElement(render, { className: styles.card, children: body })
  return href ? (
    <a className={styles.card} href={href}>
      {body}
    </a>
  ) : (
    <div className={styles.card}>{body}</div>
  )
}
