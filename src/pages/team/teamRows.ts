import type {
  InvitationsControllerList200Item,
  MembersControllerList200Item,
  StaffControllerList200Item,
} from '@/api/generated.schemas'

export type Member = MembersControllerList200Item
export type Invitation = InvitationsControllerList200Item
export type Staff = StaffControllerList200Item

type Role = Member['role']

// One person of the team, whatever stage they are at: signs in (member),
// was handed a link and hasn't used it (invited), or is a schedule nobody
// signs in to (noAccount).
export type TeamRow =
  | { id: string; name: string; role: Role; state: 'member'; member: Member }
  | {
      id: string
      name: string
      role: Role
      state: 'invited'
      invitation: Invitation
      scheduleName?: string
    }
  | {
      id: string
      name: string
      role: 'MASTER'
      state: 'noAccount'
      staff: Staff
    }

// The owner first, then everyone by name. An invitation has no name of its
// own: it is the note the inviter wrote, else the schedule it is for, else
// the role. Archived schedules and the ones linked to an account (they are
// members already) are not people to show.
export function teamRows(
  members: Member[],
  invitations: Invitation[],
  staff: Staff[],
  roleName: (role: Role) => string,
): TeamRow[] {
  const scheduleName = (staffId: string | null) =>
    staff.find((schedule) => schedule.id === staffId)?.name
  const rows: TeamRow[] = [
    ...members.map((member): TeamRow => ({
      id: `member-${member.userId}`,
      name: member.name,
      role: member.role,
      state: 'member',
      member,
    })),
    ...invitations.map((invitation): TeamRow => {
      const schedule = scheduleName(invitation.staffId)
      return {
        id: `invitation-${invitation.id}`,
        name: invitation.note || schedule || roleName(invitation.role),
        role: invitation.role,
        state: 'invited',
        invitation,
        scheduleName: schedule,
      }
    }),
    ...staff
      .filter((schedule) => schedule.userId === null && !schedule.archived)
      .map((schedule): TeamRow => ({
        id: `staff-${schedule.id}`,
        name: schedule.name,
        role: 'MASTER',
        state: 'noAccount',
        staff: schedule,
      })),
  ]
  return rows.sort(
    (a, b) =>
      Number(b.role === 'OWNER') - Number(a.role === 'OWNER') ||
      a.name.localeCompare(b.name),
  )
}
