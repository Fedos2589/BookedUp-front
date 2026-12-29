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
  | {
      id: string
      name: string
      role: Role
      state: 'member'
      member: Member
      // The schedule they take clients by; none when it is archived.
      schedule?: Staff
    }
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
// `unnamed`. Archived schedules, the ones linked to an account (they are
// members already) and the ones with a pending invitation (that row is the
// person) are not people of their own.
export function teamRows(
  members: Member[],
  invitations: Invitation[],
  staff: Staff[],
  { unnamed, language }: { unnamed: string; language: string },
): TeamRow[] {
  const invitedSchedules = new Set(
    invitations.map((invitation) => invitation.staffId),
  )
  const scheduleName = (staffId: string | null) =>
    staff.find((schedule) => schedule.id === staffId)?.name
  const rows: TeamRow[] = [
    ...members.map((member): TeamRow => ({
      id: `member-${member.userId}`,
      name: member.name,
      role: member.role,
      state: 'member',
      member,
      schedule: staff.find(
        (schedule) => schedule.id === member.staffId && !schedule.archived,
      ),
    })),
    ...invitations.map((invitation): TeamRow => {
      const schedule = scheduleName(invitation.staffId)
      return {
        id: `invitation-${invitation.id}`,
        name: invitation.note || schedule || unnamed,
        role: invitation.role,
        state: 'invited',
        invitation,
        scheduleName: schedule,
      }
    }),
    ...staff
      .filter(
        (schedule) =>
          schedule.userId === null &&
          !schedule.archived &&
          !invitedSchedules.has(schedule.id),
      )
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
      a.name.localeCompare(b.name, language),
  )
}

// The archived masters, by name: not part of the team list, brought back from
// their own.
export const archivedSchedules = (staff: Staff[], language: string) =>
  staff
    .filter((schedule) => schedule.archived)
    .sort((a, b) => a.name.localeCompare(b.name, language))
