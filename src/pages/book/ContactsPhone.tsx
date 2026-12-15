import { RiCheckLine } from '@remixicon/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { ConfirmDialog } from 'ted-ui/ConfirmDialog'
import { Typography } from 'ted-ui/Typography'

import { formatPhone } from '@/phone/formatPhone'
import styles from './ContactsPhone.module.scss'

// The phone confirmed in Telegram, with a way out when it is someone else's.
export function ContactsPhone({
  phone,
  failed,
  onNotYours,
}: {
  phone: string
  // The last «Not your number?» did not go through.
  failed: boolean
  onNotYours: () => void
}) {
  const { t } = useTranslation()
  const [asking, setAsking] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)

  return (
    <div className={styles.block}>
      <Typography variant="t3" color="grey-500">
        {t('booking.phone')}
      </Typography>
      <Typography variant="t1">{formatPhone(phone)}</Typography>
      <Typography variant="t3" color="grey-500" className={styles.confirmed}>
        <RiCheckLine size={16} aria-hidden />
        {t('booking.phoneConfirmed')}
      </Typography>
      <Button
        ref={opener}
        type="button"
        variant="ghost"
        colorScheme="blue"
        onClick={() => setAsking(true)}
      >
        {t('booking.notYourNumber')}
      </Button>
      {failed && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('booking.signOutFailed')}
        </Typography>
      )}
      {asking && (
        <ConfirmDialog
          isVisible
          colorScheme="red"
          title={t('booking.signOutTitle')}
          confirmLabel={t('booking.signOut')}
          finalFocus={opener}
          onClose={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false)
            onNotYours()
          }}
        >
          {t('booking.signOutText')}
        </ConfirmDialog>
      )}
    </div>
  )
}
