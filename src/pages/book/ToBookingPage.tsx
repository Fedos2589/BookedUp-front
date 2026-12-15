import { Link } from '@tanstack/react-router'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'

// The main way on from a dead end: the business's booking page, through the
// router (no page reload).
export function ToBookingPage({
  slug,
  label,
}: {
  slug: string
  label: string
}) {
  return (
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
        {label}
      </Button>
    </ActionBar>
  )
}
