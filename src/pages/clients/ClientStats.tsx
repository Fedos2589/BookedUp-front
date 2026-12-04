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
    { label: t('clients.stats.visits'), value: visits },
    { label: t('clients.stats.noShows'), value: noShows },
  ]

  return (
    <ul className={styles.tiles}>
      {tiles.map(({ label, value }) => (
        <li key={label} className={styles.tile}>
          <Typography variant="h3">{value}</Typography>
          <Typography variant="t3" color="grey-500">
            {label}
          </Typography>
        </li>
      ))}
    </ul>
  )
}
