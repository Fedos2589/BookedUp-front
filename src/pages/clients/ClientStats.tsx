import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import styles from './ClientStats.module.scss'

// Two tiles: how many visits and how many no-shows, the number large.
export function ClientStats({
  visits,
  noShows,
}: {
  visits: number
  noShows: number
}) {
  const { t } = useTranslation()
  const tiles = [
    { label: t('clients.stats.visits'), value: visits, color: undefined },
    {
      label: t('clients.stats.noShows'),
      value: noShows,
      color: noShows > 0 ? ('red-300' as const) : undefined,
    },
  ]

  return (
    <ul className={styles.tiles} aria-label={t('clients.stats.title')}>
      {tiles.map(({ label, value, color }) => (
        <li key={label} className={styles.tile}>
          <Typography variant="h3" color={color}>
            {value}
          </Typography>
          <Typography variant="t3" color="grey-500">
            {label}
          </Typography>
        </li>
      ))}
    </ul>
  )
}
