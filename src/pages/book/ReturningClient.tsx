import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { ConfirmPhone } from './ConfirmPhone'
import type { Contacts } from './contacts'
import { MyBookings } from './MyBookings'
import { useClientSession } from './useClientSession'

// For a business that takes no new bookings: a client with a session sees their
// own (to cancel or move); one without — on a new phone — confirms the phone
// first, as on a booking's own page.
export function ReturningClient({
  slug,
  timeZone,
  contacts,
}: {
  slug: string
  timeZone: string
  contacts: Contacts
}) {
  const { t } = useTranslation()
  const session = useClientSession()
  if (session.isLoading) return null
  if (session.phone !== null)
    return <MyBookings slug={slug} timeZone={timeZone} />
  return (
    <>
      <Typography variant="h6" component="h2">
        {t('booking.confirmPhoneTitle')}
      </Typography>
      <Typography variant="t3" color="grey-500" component="p">
        {t('booking.confirmPhoneReason')}
      </Typography>
      <ConfirmPhone
        contacts={contacts}
        onConfirmed={async () => {
          const { data } = await session.refresh()
          return Boolean(data?.phone)
        }}
      />
    </>
  )
}
