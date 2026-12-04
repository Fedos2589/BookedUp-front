import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar } from 'ted-ui/Avatar'
import { Tag } from 'ted-ui/Tag'
import { Typography } from 'ted-ui/Typography'

import { useCurrentBusiness } from '@/business/currentBusiness'
import { dateTimeIn } from '@/dates'
import styles from './Team.module.scss'
import type { TeamRow as Row } from './teamRows'

// One person of the team: who they are, their role, how far they got (an
// email, «invited», «no sign-in»), and what can be done with them (`actions`).
export function TeamRow({
  row,
  hint,
  actions,
}: {
  row: Row
  hint?: string
  actions: ReactNode
}) {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()

  const lines: (string | false | null | undefined)[] = []
  if (row.state === 'member') {
    lines.push(
      row.member.email,
      hint,
      row.member.staffId && t('team.members.takesClients'),
    )
  } else if (row.state === 'invited') {
    const until = dateTimeIn(
      new Date(row.invitation.expiresAt),
      business.timeZone,
      i18n.language,
    )
    lines.push(
      t('team.state.invited'),
      row.invitation.invitedBy &&
        t('team.invitations.invitedBy', { name: row.invitation.invitedBy }),
      until && t('team.invitations.until', { date: until }),
      row.scheduleName &&
        t('team.invite.forSchedule', { name: row.scheduleName }),
    )
  } else {
    lines.push(t('team.state.noAccount'))
  }

  return (
    <li className={styles.row}>
      <Avatar size="40" initials={row.name.slice(0, 1).toUpperCase()} />
      <div className={styles.who}>
        <div className={styles.nameLine}>
          <Typography variant="t1">{row.name}</Typography>
          <Tag
            size="small"
            colorScheme="grey"
            label={t(`team.role.${row.role}`)}
          />
        </div>
        {lines
          .filter((line): line is string => !!line)
          .map((line) => (
            <Typography key={line} variant="t3" color="grey-500">
              {line}
            </Typography>
          ))}
      </div>
      <div className={styles.actions}>{actions}</div>
    </li>
  )
}
