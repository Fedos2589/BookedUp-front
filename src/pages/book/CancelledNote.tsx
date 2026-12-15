import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

// Under a cancelled booking: what happened, and the way to book again.
export function CancelledNote({ slug }: { slug: string }) {
  const { t } = useTranslation()
  return (
    <>
      <Typography variant="t2" component="p" role="status">
        {t('booking.cancelledNote')}
      </Typography>
      <ActionBar flush>
        <Button
          variant="solid"
          colorScheme="blue"
          size="large"
          fullWidth
          nativeButton={false}
          role="link"
          render={
            <Link to="/book/$businessSlug" params={{ businessSlug: slug }} />
          }
        >
          {t('booking.bookAgain')}
        </Button>
      </ActionBar>
    </>
  )
}
