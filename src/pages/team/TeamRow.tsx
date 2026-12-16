import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar } from 'ted-ui/Avatar'
import { Tag } from 'ted-ui/Tag'
import { Typography } from 'ted-ui/Typography'

import { ROLE_TONE } from './roleTone'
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
      [
        row.invitation.invitedBy &&
          t('team.invitations.invitedBy', { name: row.invitation.invitedBy }),
        until && t('team.invitations.until', { date: until }),
      ]
        .filter(Boolean)
        .join(' · '),
      row.scheduleName &&
        t('team.invite.forSchedule', { name: row.scheduleName }),
      t('team.invitations.lost'),
    )
  }

  return (
    <li className={styles.row}>
      <Avatar size="40" initials={row.name.slice(0, 1).toUpperCase()} />
      <div className={styles.who}>
        <div className={styles.nameLine}>
          <Typography variant="t1">{row.name}</Typography>
          <Tag
            size="small"
            colorScheme={ROLE_TONE[row.role]}
            label={t(`team.role.${row.role}`)}
          />
          {row.state !== 'member' && (
            <Tag
              size="small"
              variant="outlined"
              colorScheme={row.state === 'invited' ? 'orange' : 'grey'}
              label={t(`team.state.${row.state}`)}
            />
          )}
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
