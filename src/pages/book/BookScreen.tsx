import type { ReactNode } from 'react'

import { LegalFooter } from '@/legal/LegalFooter'
import styles from './BookingPage.module.scss'

// A screen of the client's pages: its content, then the seller's footer.
export function BookScreen({
  className = '',
  businessName,
  children,
}: {
  className?: string
  businessName?: string
  children: ReactNode
}) {
  return (
    <>
      <main className={`${styles.page} ${className}`}>{children}</main>
      <LegalFooter businessName={businessName} />
    </>
  )
}
