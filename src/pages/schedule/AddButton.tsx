import { RiAddLine } from '@remixicon/react'
import type { ReactNode, Ref } from 'react'
import { Button } from 'ted-ui/Button'

import styles from './Schedule.module.scss'

// «Add a date / a vacation / a group…» under a list of them: a bordered
// button with a plus, so it reads as something to press, not as a heading.
export function AddButton({
  onClick,
  children,
  ref,
}: {
  onClick: () => void
  children: ReactNode
  ref?: Ref<HTMLButtonElement>
}) {
  return (
    <Button
      ref={ref}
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
