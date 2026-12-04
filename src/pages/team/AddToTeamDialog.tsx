import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Modal } from 'ted-ui/Modal'

import styles from './Team.module.scss'

// The one «add» of the page: a person who will sign in themselves (an
// invitation link) or a master the business books clients to without a
// sign-in (a schedule by name). Each answer is the next dialog.
export function AddToTeamDialog({
  open,
  onClose,
  onInvite,
  onAddMaster,
  finalFocus,
}: {
  open: boolean
  onClose: () => void
  onInvite: () => void
  onAddMaster: () => void
  finalFocus?: ComponentProps<typeof Modal>['finalFocus']
}) {
  const { t } = useTranslation()

  return (
    <Modal
      isVisible={open}
      title={t('team.add.title')}
      onClose={onClose}
      finalFocus={finalFocus}
    >
      <div className={styles.choices}>
        <Button
          variant="solid"
          colorScheme="outline"
          fullWidth
          onClick={onInvite}
        >
          {t('team.add.invite')}
        </Button>
        <Button
          variant="solid"
          colorScheme="outline"
          fullWidth
          onClick={onAddMaster}
        >
          {t('team.add.noAccount')}
        </Button>
      </div>
    </Modal>
  )
}
