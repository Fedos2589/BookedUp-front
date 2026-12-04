import { RiMoreLine } from '@remixicon/react'
import { useState } from 'react'
import { Button } from 'ted-ui/Button'
import { IconButton } from 'ted-ui/IconButton/IconButton'
import { Popover } from 'ted-ui/Popover/Popover'

import styles from './RowMenu.module.scss'

export type RowMenuItem = {
  key: string
  label: string
  danger?: boolean
  onSelect: () => void
}

// The «⋯» of a team row: the actions that are not what you come here for
// (change the role, remove), out of sight until asked for. A short list of
// buttons in a popover, like the language's.
export function RowMenu({
  label,
  items,
  disabled,
  loading,
}: {
  label: string
  items: RowMenuItem[]
  disabled?: boolean
  loading?: boolean
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [open, setOpen] = useState(false)

  return (
    <>
      <IconButton
        ref={setAnchor}
        size="medium"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        disabled={disabled}
        loading={loading}
        onClick={() => setOpen((value) => !value)}
      >
        <RiMoreLine size={20} aria-hidden />
      </IconButton>
      <Popover
        open={open}
        onOpenChange={setOpen}
        anchor={anchor}
        align="end"
        aria-label={label}
        className={styles.popup}
      >
        {items.map(({ key, label: text, danger, onSelect }) => (
          <Button
            key={key}
            variant="ghost"
            colorScheme={danger ? 'red' : 'grey'}
            align="left"
            fullWidth
            onClick={() => {
              setOpen(false)
              onSelect()
            }}
          >
            {text}
          </Button>
        ))}
      </Popover>
    </>
  )
}
