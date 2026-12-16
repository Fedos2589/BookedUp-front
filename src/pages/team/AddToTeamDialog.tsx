import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Modal } from 'ted-ui/Modal'
import { Typography } from 'ted-ui/Typography'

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
          align="left"
          onClick={onInvite}
        >
          <span className={styles.choice}>
            <Typography variant="h6" component="span">
              {t('team.add.inviteTitle')}
            </Typography>
            <Typography variant="t4" component="span" color="grey-500">
              {t('team.add.inviteHint')}
            </Typography>
          </span>
        </Button>
        <Button
          variant="solid"
          colorScheme="outline"
          fullWidth
          align="left"
          onClick={onAddMaster}
        >
          <span className={styles.choice}>
            <Typography variant="h6" component="span">
              {t('team.add.noAccountTitle')}
            </Typography>
            <Typography variant="t4" component="span" color="grey-500">
              {t('team.add.noAccountHint')}
            </Typography>
          </span>
        </Button>
      </div>
    </Modal>
  )
}
