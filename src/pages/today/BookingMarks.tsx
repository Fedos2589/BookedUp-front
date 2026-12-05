import { useTranslation } from 'react-i18next'
import { Tag } from 'ted-ui/Tag'

import type { Standing } from './standing'

// The booking that is on and the one that is next get a solid tag: the only
// fill that shows on a grey card. Everything else (ended, confirmed…) is text
// in the card's grey line, so a row never holds more than one mark.
export function BookingMarks({ standing }: { standing: Standing }) {
  const { t } = useTranslation()
  if (standing === 'now')
    return <Tag size="small" isActive label={t('today.now')} />
  if (standing === 'next')
    return <Tag size="small" isActive label={t('today.next')} />
  return null
}
