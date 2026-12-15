import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { ConfirmDialog } from 'ted-ui/ConfirmDialog'
import { Typography } from 'ted-ui/Typography'

import { timeIn, weekdayDateIn } from '@/dates'
import styles from './BookingPage.module.scss'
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
  const start = new Date(startsAt)
  const when = [
    weekdayDateIn(start, timeZone, i18n.language, 'long'),
    timeIn(start, timeZone),
  ]
    .filter(Boolean)
    .join(', ')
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
        title={t('booking.cancelTitle', { when })}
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
