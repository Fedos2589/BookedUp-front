import { Link } from '@tanstack/react-router'
import { Button } from 'ted-ui/Button'

// A legal document link inside the consent sentence, in a new tab.
export function ConsentLink({
  doc,
  children,
}: {
  doc: string
  children?: string
}) {
  return (
    <Button
      variant="ghost"
      colorScheme="blue"
      size="small"
      nativeButton={false}
      role="link"
      render={
        <Link
          to="/legal/$doc"
          params={{ doc }}
          target="_blank"
          rel="noopener"
        />
      }
    >
      {children}
    </Button>
  )
}
