import { Navigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import { AddMasterDialog } from './AddMasterDialog'
import { AddToTeamDialog } from './AddToTeamDialog'
import { InviteDialog } from './InviteDialog'
import styles from './Team.module.scss'
import { TeamList } from './TeamList'
import type { Staff } from './teamRows'

// Who works in the business and who is invited to: the owner's and the
// admins' page (roles.ts): one list of everyone.
export function TeamPage() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  // The dialog that is open: the choice, an invitation (with no schedule, or
  // for one without an account) or a master by name.
  const [dialog, setDialog] = useState<
    { kind: 'add' | 'master' } | { kind: 'invite'; staff?: Staff }
  >()
  const addButton = useRef<HTMLButtonElement>(null)
  // Focus goes back to what opened the dialogs: the title row's button, or
  // the «Invite» of a row.
  const opener = useRef<HTMLElement | null>(null)
  const close = () => setDialog(undefined)

  // The navigation has no link here for this role; an address typed by hand
  // lands on the dashboard, without asking the back for what it would refuse.
  if (!roleCan(business.role, 'viewTeam'))
    return <Navigate to="/today" replace />

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <Typography variant="h3" component="h1">
          {t('team.title')}
        </Typography>
        <Button
          ref={addButton}
          variant="solid"
          colorScheme="blue"
          size="small"
          onClick={() => {
            opener.current = addButton.current
            setDialog({ kind: 'add' })
          }}
        >
          {t('team.add.title')}
        </Button>
      </div>
      <TeamList
        onInvite={(staff, button) => {
          opener.current = button
          setDialog({ kind: 'invite', staff })
        }}
      />
      <AddToTeamDialog
        open={dialog?.kind === 'add'}
        onClose={close}
        onInvite={() => setDialog({ kind: 'invite' })}
        onAddMaster={() => setDialog({ kind: 'master' })}
        finalFocus={opener}
      />
      <AddMasterDialog
        open={dialog?.kind === 'master'}
        onClose={close}
        finalFocus={opener}
      />
      <InviteDialog
        open={dialog?.kind === 'invite'}
        staff={dialog?.kind === 'invite' ? dialog.staff : undefined}
        onClose={close}
        finalFocus={opener}
      />
    </main>
  )
}
