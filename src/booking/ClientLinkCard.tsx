import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { BookingCard } from './BookingCard'

// A client as a card that is the link to their page: the name, under it what
// tells them apart (a phone, whose account), and a status at the end.
export function ClientLinkCard({
  clientId,
  name,
  subtitle,
  status,
}: {
  clientId: string
  name: string
  subtitle?: ReactNode
  status?: ReactNode
}) {
  return (
    <BookingCard
      title={name}
      subtitle={subtitle}
      status={status}
      render={<Link to="/clients/$clientId" params={{ clientId }} />}
    />
  )
}
