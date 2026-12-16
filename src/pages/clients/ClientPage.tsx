import {
  RiCalendarEventLine,
  RiPencilLine,
  RiPhoneLine,
  RiTelegramLine,
} from '@remixicon/react'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import { useClientsControllerCard } from '@/api/clients/clients'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { formatPhone } from '@/phone/formatPhone'
import { ApiError } from '@/apiFetch'
import { ClientDialog } from './ClientDialog'
import { ClientHistory } from './ClientHistory'
import { ClientStats } from './ClientStats'
import styles from './Clients.module.scss'
import { telegramLink } from './telegramLink'

const route = getRouteApi('/cabinet/clients/$clientId')

// One client: the phone (or whose account a dependent comes with), the
// dependents, the counters, the note and the history of bookings.
export function ClientPage() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const { clientId } = route.useParams()
  const card = useClientsControllerCard(business.id, clientId)
  const [editing, setEditing] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)

  if (card.isPending)
    return (
      <main className={styles.page}>
        <Spinner size="medium" aria-label={t('common.loading')} />
      </main>
    )
  if (card.isError) {
    const missing = card.error instanceof ApiError && card.error.status === 404
    return (
      <main className={styles.page}>
        <Typography variant="h3" component="h1">
          {t(missing ? 'clients.notFound' : 'clients.cardFailed')}
        </Typography>
        {!missing && (
          <Button
            variant="ghost"
            colorScheme="black"
            loading={card.isFetching}
            onClick={() => void card.refetch()}
          >
            {t('common.tryAgain')}
          </Button>
        )}
        <Link to="/clients" className={styles.link}>
          {t('clients.all')}
        </Link>
      </main>
    )
  }

  const client = card.data
  const telegram = telegramLink(client)
  return (
    <main className={styles.page}>
      <Typography variant="h3" component="h1">
        {client.name}
      </Typography>
      {client.guardian ? (
        <Typography variant="t2">
          <Trans
            i18nKey="clients.viaLink"
            values={{ name: client.guardian.name }}
            components={{
              guardian: (
                <Button
                  variant="ghost"
                  colorScheme="blue"
                  size="small"
                  nativeButton={false}
                  render={
                    <Link
                      to="/clients/$clientId"
                      params={{ clientId: client.guardian.id }}
                    />
                  }
                >
                  {null}
                </Button>
              ),
            }}
          />
        </Typography>
      ) : null}
      <div className={styles.contacts}>
        <Button
          variant="solid"
          colorScheme="blue"
          size="small"
          nativeButton={false}
          render={
            <Link
              to="/calendar"
              search={{ newBooking: true, clientId: client.id }}
            />
          }
        >
          <RiCalendarEventLine size={16} aria-hidden />
          {t('clients.book')}
        </Button>
        {!client.guardian && client.phone && (
          <Button
            variant="solid"
            colorScheme="outline"
            size="small"
            href={`tel:${client.phone}`}
          >
            <RiPhoneLine size={16} aria-hidden />
            {formatPhone(client.phone)}
          </Button>
        )}
        {telegram && (
          <Button
            variant="solid"
            colorScheme="outline"
            size="small"
            href={telegram}
            target="_blank"
            rel="noopener noreferrer"
          >
            <RiTelegramLine size={16} aria-hidden />
            {t('clients.writeTelegram')}
          </Button>
        )}
        <Button
          ref={editButton}
          variant="solid"
          colorScheme="outline"
          size="small"
          onClick={() => setEditing(true)}
        >
          <RiPencilLine size={16} aria-hidden />
          {t('clients.edit')}
        </Button>
      </div>
      {client.dependents.length > 0 && (
        <section className={styles.dependentsBlock}>
          <Typography variant="h5" component="h2">
            {t('clients.dependents')}
          </Typography>
          <ul className={styles.dependents}>
            {client.dependents.map((dependent) => (
              <li key={dependent.id}>
                <Button
                  variant="solid"
                  colorScheme="outline"
                  size="small"
                  nativeButton={false}
                  render={
                    <Link
                      to="/clients/$clientId"
                      params={{ clientId: dependent.id }}
                    />
                  }
                >
                  {dependent.name}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ClientStats visits={client.visitCount} noShows={client.noShowCount} />
      <Typography variant="t4" color="grey-400">
        {t('clients.stats.visitsNote')}
      </Typography>
      {client.note && <Typography variant="t3">{client.note}</Typography>}
      <Typography variant="h5" component="h2">
        {t('clients.history.title')}
      </Typography>
      <ClientHistory clientId={clientId} />
      {editing && (
        <ClientDialog
          client={client}
          opener={editButton}
          onClose={() => setEditing(false)}
        />
      )}
    </main>
  )
}
