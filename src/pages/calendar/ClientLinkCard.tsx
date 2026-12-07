import { Link } from '@tanstack/react-router'

import { BookingCard } from '@/booking/BookingCard'
import { formatPhone } from '@/phone/formatPhone'

// A client as a card that is the link to their page: the name, the phone under it.
export function ClientLinkCard({
  clientId,
  name,
  phone,
}: {
  clientId: string
  name: string
  phone: string
}) {
  return (
    <BookingCard
      title={name}
      subtitle={formatPhone(phone)}
      render={<Link to="/clients/$clientId" params={{ clientId }} />}
    />
  )
}
