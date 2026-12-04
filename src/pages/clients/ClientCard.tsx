import { RiArrowRightSLine } from '@remixicon/react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import type { ClientsControllerList200ItemsItem } from '@/api/generated.schemas'
import { formatPhone } from '@/phone/formatPhone'
import styles from './ClientCard.module.scss'

// One client as a card that is the link to their page: the name in bold, under
// it the phone, or whose account a dependent comes with, and the no-shows when
// there are any.
export function ClientCard({
  client,
}: {
  client: ClientsControllerList200ItemsItem
}) {
  const { t } = useTranslation()

  return (
    <Link
      to="/clients/$clientId"
      params={{ clientId: client.id }}
      className={styles.card}
    >
      <span className={styles.text}>
        <Typography variant="h5">{client.name}</Typography>
        <Typography variant="t3" color="grey-500">
          {client.guardian
            ? t('clients.via', { name: client.guardian.name })
            : client.phone && formatPhone(client.phone)}
        </Typography>
        {client.noShowCount > 0 && (
          <Typography variant="t4" color="red-300">
            {t('clients.noShows', { count: client.noShowCount })}
          </Typography>
        )}
      </span>
      <RiArrowRightSLine className={styles.chevron} aria-hidden />
    </Link>
  )
}
