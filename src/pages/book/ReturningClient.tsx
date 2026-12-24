import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { ConfirmPhone } from './ConfirmPhone'
import type { Contacts } from './contacts'
import { MyBookings } from './MyBookings'
import { useClientSession } from './useClientSession'

// For a business that takes no new bookings: a client with a session sees their
// own (to cancel or move); one without — on a new phone — can confirm the phone
// (on request: a newcomer has no bookings, and is not sent to Telegram for
// nothing), as on a booking's own page.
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
  const [confirming, setConfirming] = useState(false)
  if (session.isLoading) return null
  if (session.phone !== null)
    return <MyBookings slug={slug} timeZone={timeZone} />
  if (!confirming)
    return (
      <Button
        variant="ghost"
        colorScheme="blue"
        onClick={() => setConfirming(true)}
      >
        {t('booking.myBookings')}
      </Button>
    )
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
