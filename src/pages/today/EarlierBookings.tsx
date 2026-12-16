import { RiArrowDownSLine, RiArrowUpSLine } from '@remixicon/react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'

import styles from './Today.module.scss'

// The day's finished bookings, folded away under «Earlier (n)» so that what is
// still to come is the first thing on the screen.
export function EarlierBookings({
  count,
  children,
}: {
  count: number
  children: ReactNode
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const Chevron = open ? RiArrowUpSLine : RiArrowDownSLine

  return (
    <>
      <Button
        variant="ghost"
        colorScheme="black"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={styles.earlier}
      >
        {t('today.earlier', { count })}
        <Chevron size={16} aria-hidden />
      </Button>
      {open && <ul className={styles.list}>{children}</ul>}
    </>
  )
}
