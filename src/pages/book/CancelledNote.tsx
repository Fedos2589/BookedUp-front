import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { ToBookingPage } from './ToBookingPage'

// Under a cancelled booking: what happened, and the way to book again.
export function CancelledNote({ slug }: { slug: string }) {
  const { t } = useTranslation()
  return (
    <>
      <Typography variant="t2" component="p">
        {t('booking.cancelledNote')}
      </Typography>
      <ToBookingPage slug={slug} label={t('booking.bookAgain')} />
    </>
  )
}
