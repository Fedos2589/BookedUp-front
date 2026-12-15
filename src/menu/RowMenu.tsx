import { RiMoreLine, type RemixiconComponentType } from '@remixicon/react'
import { type RefObject, useState } from 'react'
import { Button } from 'ted-ui/Button'
import { IconButton } from 'ted-ui/IconButton/IconButton'
import { Popover } from 'ted-ui/Popover/Popover'

import styles from './RowMenu.module.scss'

export type RowMenuItem = {
  key: string
  label: string
  // Shown before the label: the row reads at a glance, without the word. The
  // menu sets its size, so the rows agree.
  icon: RemixiconComponentType
  danger?: boolean
  onSelect: () => void
}

// The «⋯» of a list row (a team member, a group): the actions that are not what you come here for
// (change, remove), out of sight until asked for. A short list of
// buttons in a popover, like the language's.
export function RowMenu({
  label,
  items,
  disabled,
  loading,
  returnFocus,
}: {
  label: string
  items: RowMenuItem[]
  disabled?: boolean
  loading?: boolean
  // Set to this menu's button when an item is chosen, for a dialog that the
  // item opens to give focus back to.
  returnFocus?: RefObject<HTMLElement | null>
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
        {items.map(({ key, label: text, icon: Icon, danger, onSelect }) => (
          <Button
            key={key}
            variant="nav"
            colorScheme={danger ? 'red' : undefined}
            align="left"
            fullWidth
            onClick={() => {
              setOpen(false)
              if (returnFocus) returnFocus.current = anchor
              onSelect()
            }}
          >
            <Icon size={18} aria-hidden />
            {text}
          </Button>
        ))}
      </Popover>
    </>
  )
}
