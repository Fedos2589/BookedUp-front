import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { MyBookings } from './MyBookings'
import { useStepHeading } from './useStepHeading'

type Props = { slug: string; timeZone: string }

// The step of a business with no masters: the heading, the client's own
// bookings, and that there is nothing to book.
export function NoMasters({ slug, timeZone }: Props) {
  const { t } = useTranslation()
  const heading = useStepHeading()
  return (
    <>
      <Typography variant="h3" component="h2" tabIndex={-1} ref={heading}>
        {t('booking.whenAndWho')}
      </Typography>
      <MyBookings slug={slug} timeZone={timeZone} />
      <Typography variant="t2" color="grey-500">
        {t('booking.noFreeTime')}
      </Typography>
    </>
  )
}
