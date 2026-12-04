import type { ReactNode } from 'react'
import { Switch } from 'ted-ui/Switch'
import { Typography } from 'ted-ui/Typography'

import styles from './ChannelRow.module.scss'

type Props = {
  // A Remix icon of the channel; decorative, the label names it.
  icon: ReactNode
  label: string
  // What the channel reaches (an email, a @username), shown while it is on.
  address?: string
  note?: string
  on: boolean
  // The follow-up of turning it on (or off) is running: the switch waits.
  pending: boolean
  onTurnOn: () => void
  onTurnOff: () => void
  // Shown under the row while the channel is off (e.g. a link to follow).
  children?: ReactNode
}

// One channel: icon and a switch named by the channel. Once it is on, its
// address (if known) is under the name.
export function ChannelRow({
  icon,
  label,
  address,
  note,
  on,
  pending,
  onTurnOn,
  onTurnOff,
  children,
}: Props) {
  return (
    <li className={styles.row}>
      <div className={styles.head}>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        <Switch
          className={styles.switch}
          label={label}
          hint={on ? address : undefined}
          checked={on}
          pending={pending}
          onCheckedChange={(next) => (next ? onTurnOn() : onTurnOff())}
        />
      </div>
      {!on && children}
      {note && (
        <Typography variant="t4" color="grey-500">
          {note}
        </Typography>
      )}
    </li>
  )
}
