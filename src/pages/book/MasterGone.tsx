import { RiCalendarCloseLine } from '@remixicon/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { EmptyState } from 'ted-ui/EmptyState'

import { type Contacts, hasContacts } from './contacts'

// «Change time» for a booking whose master no longer takes bookings: there are
// no times to offer, so why, and whom to ask (the page shows the contacts
// above).
export function MasterGone({
  name,
  contacts,
  back,
}: {
  name: string
  contacts: Contacts
  back: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <>
      <EmptyState
        icon={<RiCalendarCloseLine />}
        headingLevel={2}
        title={t('booking.masterGone', { name })}
        text={t(
          hasContacts(contacts)
            ? 'booking.masterGoneContacts'
            : 'booking.masterGoneText',
        )}
      />
      <ActionBar flush>{back}</ActionBar>
    </>
  )
}
