import { Navigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleCan } from '@/business/roles'
import { AddMasterForm } from './AddMasterForm'
import { InviteDialog } from './InviteDialog'
import styles from './Team.module.scss'
import { TeamList } from './TeamList'
import type { Staff } from './teamRows'

// Who works in the business and who is invited to: the owner's and the
// admins' page (roles.ts): one list of everyone.
export function TeamPage() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  // Open with no schedule, or for one without an account.
  const [inviting, setInviting] = useState<{ staff?: Staff }>()

  // The navigation has no link here for this role; an address typed by hand
  // lands on the dashboard, without asking the back for what it would refuse.
  if (!roleCan(business.role, 'viewTeam')) return <Navigate to="/" replace />

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <Typography variant="h3" component="h1">
          {t('team.title')}
        </Typography>
        <Button
          variant="solid"
          colorScheme="blue"
          size="small"
          onClick={() => setInviting({})}
        >
          {t('team.invitations.invite')}
        </Button>
      </div>
      <TeamList onInvite={(staff) => setInviting({ staff })} />
      <AddMasterForm />
      <InviteDialog
        open={!!inviting}
        staff={inviting?.staff}
        onClose={() => setInviting(undefined)}
      />
    </main>
  )
}
