import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from 'ted-ui/Modal'
import { Typography } from 'ted-ui/Typography'

import type { Staff } from './teamRows'

// Asked before a master is archived: what it frees and what it leaves as it
// is. Open while there is a `staff` to ask about.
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

  return (
    <Modal
      isVisible={!!staff}
      finalFocus={finalFocus}
      title={t('team.archive.title', { name: staff?.name })}
      onClose={onClose}
      buttons={[
        {
          variant: 'ghost',
          colorScheme: 'grey',
          children: t('team.cancel'),
          onClick: onClose,
        },
        {
          variant: 'solid',
          colorScheme: 'red',
          children: t('team.archive.confirm'),
          loading,
          onClick: () => staff && onConfirm(staff),
        },
      ]}
    >
      <Typography variant="t3" component="p">
        {t('team.archive.text')}
      </Typography>
    </Modal>
  )
}
