import { RiCalendarCloseLine } from '@remixicon/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { ConfirmDialog } from 'ted-ui/ConfirmDialog'
import { Typography } from 'ted-ui/Typography'

import styles from './BookingPage.module.scss'
import { bookingWhen } from './bookingWhen'
import { changeFailureKey } from './bookRefusal'

type Props = {
  // Cancels the booking; rejects with the refusal. The parent owns the mutation
  // (and what is refetched after it), so a token and an id both fit.
  onCancel: () => Promise<unknown>
  isPending: boolean
  // The booking's start, named in the question, in the business's zone.
  startsAt: string
  timeZone: string
}

// «Cancel booking» behind a confirmation. A failure is said under the button.
export function CancelBooking({
  onCancel,
  isPending,
  startsAt,
  timeZone,
}: Props) {
  const { t, i18n } = useTranslation()
  const when = bookingWhen(startsAt, timeZone, i18n.language)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<unknown>()
  const opener = useRef<HTMLButtonElement>(null)

  return (
    <>
      {/* The button and its error are one item of whatever row or column
        this sits in. */}
      <div className={styles.cancel}>
        <Button
          ref={opener}
          variant="ghost"
          colorScheme="red"
          fullWidth
          onClick={() => setAsking(true)}
        >
          <RiCalendarCloseLine size={16} aria-hidden />
          {t('booking.cancelBooking')}
        </Button>
        {error !== undefined && (
          <Typography variant="t4" color="red-300" role="alert">
            {t(changeFailureKey(error))}
          </Typography>
        )}
      </div>
      <ConfirmDialog
        isVisible={asking}
        colorScheme="red"
        title={
          when
            ? t('booking.cancelTitle', { when })
            : t('booking.cancelTitleBare')
        }
        confirmLabel={t('booking.cancelConfirm')}
        cancelLabel={t('booking.cancelKeep')}
        loading={isPending}
        finalFocus={opener}
        onClose={() => setAsking(false)}
        onConfirm={() => {
          setError(undefined)
          onCancel()
            .catch(setError)
            .finally(() => setAsking(false))
        }}
      />
    </>
  )
}
