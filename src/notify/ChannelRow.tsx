import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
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
  loading: boolean
  onTurnOn: () => void
  // Absent where the back has no way to turn the channel off.
  onTurnOff?: () => void
  // Shown under the row while the channel is off (e.g. a link to follow).
  children?: ReactNode
}

// One channel: icon and name, then «Turn on» while it is off; once it is on,
// its address under the name (if known) and «Turn off».
export function ChannelRow({
  icon,
  label,
  address,
  note,
  on,
  loading,
  onTurnOn,
  onTurnOff,
  children,
}: Props) {
  const { t } = useTranslation()
  return (
    <li className={styles.row}>
      <div className={styles.head}>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        <div className={styles.label}>
          <Typography variant="t2" component="div">
            {label}
          </Typography>
          {on && address && (
            <Typography variant="t3" color="grey-500" component="div">
              {address}
            </Typography>
          )}
        </div>
        {on ? (
          onTurnOff && (
            <Button
              size="small"
              variant="ghost"
              colorScheme="blue"
              loading={loading}
              aria-label={t('notify.turnOffChannel', { label })}
              onClick={onTurnOff}
            >
              {t('notify.turnOff')}
            </Button>
          )
        ) : (
          <Button
            size="small"
            variant="solid"
            colorScheme="outline"
            loading={loading}
            aria-label={t('notify.turnOnChannel', { label })}
            onClick={onTurnOn}
          >
            {t('notify.turnOn')}
          </Button>
        )}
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
