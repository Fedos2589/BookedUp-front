import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import type { ClientsControllerList200ItemsItem } from '@/api/generated.schemas'
import { BookingCard } from '@/booking/BookingCard'
import { formatPhone } from '@/phone/formatPhone'

// One client as a card that is the link to their page: the name, under it the
// phone, or whose account a dependent comes with, and the no-shows when there
// are any.
export function ClientCard({
  client,
}: {
  client: ClientsControllerList200ItemsItem
}) {
  const { t } = useTranslation()
  const subtitle = client.guardian
    ? t('clients.via', { name: client.guardian.name })
    : client.phone
      ? formatPhone(client.phone)
      : undefined

  return (
    <BookingCard
      title={client.name}
      subtitle={subtitle}
      status={
        client.noShowCount > 0 && (
          <Typography variant="t4" color="red-300">
            {t('clients.noShows', { count: client.noShowCount })}
          </Typography>
        )
      }
      render={<Link to="/clients/$clientId" params={{ clientId: client.id }} />}
    />
  )
}
