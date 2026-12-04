import { RiAddLine } from '@remixicon/react'
import type { ReactNode } from 'react'
import { Button } from 'ted-ui/Button'

import styles from './Schedule.module.scss'

// «Add a date / a vacation / a group…» under a list of them: a bordered
// button with a plus, so it reads as something to press, not as a heading.
export function AddButton({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button
      type="button"
      variant="solid"
      colorScheme="outline"
      size="small"
      className={styles.add}
      onClick={onClick}
    >
      <RiAddLine size={16} aria-hidden />
      {children}
    </Button>
  )
}
