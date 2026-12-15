import { RiPhoneLine, RiTelegramLine } from '@remixicon/react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'

import { formatPhone } from '@/phone/formatPhone'
import type { Contacts } from './contacts'
import styles from './ContactLinks.module.scss'

// What the business gave for a client to reach it: a call and a chat. Nothing
// given, nothing shown. Both are secondary buttons — a page has one blue main
// action — unless the call is the page's only way on (`primary`).
export function ContactLinks({
  contacts,
  primary = false,
}: {
  contacts?: Contacts
  primary?: boolean
}) {
  const { t } = useTranslation()
  if (!contacts?.phone && !contacts?.telegramUsername) return null
  return (
    <div className={styles.contacts}>
      {contacts.phone && (
        <Button
          variant="solid"
          colorScheme={primary ? 'blue' : 'outline'}
          fullWidth
          href={`tel:${contacts.phone}`}
        >
          <RiPhoneLine size={16} aria-hidden />
          {t('booking.contacts.call', { phone: formatPhone(contacts.phone) })}
        </Button>
      )}
      {contacts.telegramUsername && (
        <Button
          variant="solid"
          colorScheme="outline"
          fullWidth
          href={`https://t.me/${contacts.telegramUsername}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <RiTelegramLine size={16} aria-hidden />
          {t('booking.contacts.telegram')}
        </Button>
      )}
    </div>
  )
}
