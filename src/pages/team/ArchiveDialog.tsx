import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from 'ted-ui/ConfirmDialog'

import type { Staff } from './teamRows'

// Asked before a master is archived: what it frees and what it leaves as it
// is. One with an account stays in the team, and is asked about as «no more
// clients». Open while there is a `staff` to ask about.
export function ArchiveDialog({
  staff,
  loading,
  finalFocus,
  onConfirm,
  onClose,
}: {
  staff?: Staff
  loading: boolean
  finalFocus: RefObject<HTMLElement | null>
  onConfirm: (staff: Staff) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const member = !!staff?.userId

  return (
    <ConfirmDialog
      isVisible={!!staff}
      finalFocus={finalFocus}
      title={t(member ? 'team.archive.stopTitle' : 'team.archive.title', {
        name: staff?.name,
      })}
      confirmLabel={t(member ? 'team.archive.stop' : 'team.archive.confirm')}
      colorScheme="red"
      loading={loading}
      onConfirm={() => staff && onConfirm(staff)}
      onClose={onClose}
    >
      {t(member ? 'team.archive.stopText' : 'team.archive.text')}
    </ConfirmDialog>
  )
}
