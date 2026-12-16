import { RiSettings3Line } from '@remixicon/react'
import type { TFunction } from 'i18next'
import { Button } from 'ted-ui/Button'
import { toast } from 'ted-ui/Toast/Toast'

// A master exists, but clients can't book until the hours are on: say so, and
// link to that master's hours. The toast lives outside the router, so the link
// navigates by the function it is given; it stays an <a href> for the browser.
export function masterAddedToast(
  t: TFunction,
  staffId: string,
  goToSchedule: () => void,
) {
  toast(
    <span>
      {t('team.masterAdded')}{' '}
      <Button
        variant="ghost"
        colorScheme="white"
        size="small"
        href={`/schedule?staffId=${staffId}`}
        onClick={(event) => {
          event.preventDefault()
          goToSchedule()
        }}
      >
        <RiSettings3Line size={16} aria-hidden />
        {t('team.masterAddedGo')}
      </Button>
    </span>,
  )
}
