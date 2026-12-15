import { RiPhoneLine } from '@remixicon/react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from 'ted-ui/EmptyState'

import { ContactLinks } from './ContactLinks'
import { type Contacts, hasContacts } from './contacts'

// The server has no Telegram, so nobody can confirm a phone: no booking online.
// The client is offered whatever way to the business it has given.
export function OnlineBookingOff({ contacts }: { contacts?: Contacts }) {
  const { t } = useTranslation()
  return (
    <EmptyState
      icon={<RiPhoneLine />}
      headingLevel={2}
      title={t('booking.offTitle')}
      text={t(
        hasContacts(contacts) ? 'booking.offTextContacts' : 'booking.offText',
      )}
    >
      <ContactLinks contacts={contacts} primary />
    </EmptyState>
  )
}
