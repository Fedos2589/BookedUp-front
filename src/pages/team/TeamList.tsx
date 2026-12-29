import {
  RiArchiveLine,
  RiShieldUserLine,
  RiUserStarLine,
  RiUserUnfollowLine,
} from '@remixicon/react'
import { useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Modal } from 'ted-ui/Modal'
import { Spinner } from 'ted-ui/Spinner/Spinner'
import { Typography } from 'ted-ui/Typography'

import { useMeControllerMeSuspense } from '@/api/account/account'
import {
  useInvitationsControllerList,
  useInvitationsControllerRevoke,
} from '@/api/invitations/invitations'
import {
  useMembersControllerChangeRole,
  useMembersControllerList,
  useMembersControllerRemove,
} from '@/api/members/members'
import {
  useStaffControllerCreate,
  useStaffControllerList,
  useStaffControllerUpdate,
} from '@/api/staff/staff'
import { PaymentRefusal } from '@/billing/PaymentRefusal'
import { paymentRequiredCode } from '@/billing/paymentRequired'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { roleManages, rolesManagedBy } from '@/business/roles'
import { RowMenu } from '@/menu/RowMenu'
import { ArchiveDialog } from './ArchiveDialog'
import { ArchivedList } from './ArchivedList'
import styles from './Team.module.scss'
import { masterAddedToast } from './masterAddedToast'
import { changeErrorText, useReloadTeam } from './teamChanges'
import { TeamRow } from './TeamRow'
import {
  archivedSchedules,
  type Member,
  type Staff,
  teamRows,
} from './teamRows'

// Everyone in one list: members (the ones this account manages can be moved
// to another role or removed), invitations (revoked here: the link itself is
// shown once, in InviteDialog) and schedules nobody signs in to (invited from
// here). A master can be archived from their row and brought back from the
// archive under the list. The lists load together; one that fails offers a retry for all.
export function TeamList({
  onInvite,
}: {
  onInvite: (staff: Staff, opener: HTMLElement) => void
}) {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()
  const { data: account } = useMeControllerMeSuspense()
  const members = useMembersControllerList(business.id)
  const invitations = useInvitationsControllerList(business.id)
  const staff = useStaffControllerList(business.id)
  const [removing, setRemoving] = useState<Member>()
  const [archiving, setArchiving] = useState<Staff>()
  // The «⋯» that opened the dialog, where focus goes back to.
  const menuButton = useRef<HTMLElement | null>(null)

  const reload = useReloadTeam()
  const changeRole = useMembersControllerChangeRole({
    mutation: { onSettled: reload },
  })
  const remove = useMembersControllerRemove({
    mutation: { onSettled: reload },
  })
  const navigate = useNavigate()
  const addSchedule = useStaffControllerCreate({
    mutation: {
      onSettled: reload,
      onSuccess: (created) =>
        masterAddedToast(
          t,
          created.id,
          () =>
            void navigate({
              to: '/schedule',
              search: { staffId: created.id },
            }),
        ),
    },
  })
  const revoke = useInvitationsControllerRevoke({
    mutation: { onSettled: reload },
  })
  const archive = useStaffControllerUpdate({
    mutation: { onSettled: reload },
  })
  // Apart from `archive`: its error is said under the archive, not above the list.
  const restore = useStaffControllerUpdate({
    mutation: { onSettled: reload },
  })
  const failed =
    changeRole.error ??
    remove.error ??
    addSchedule.error ??
    revoke.error ??
    archive.error
  // One change at a time: each mutation shows the spinner and the error of its
  // last call only, so a second click would hide the first (review of #7).
  const busy =
    changeRole.isPending ||
    addSchedule.isPending ||
    revoke.isPending ||
    archive.isPending ||
    restore.isPending
  const resetErrors = () => {
    changeRole.reset()
    remove.reset()
    addSchedule.reset()
    revoke.reset()
    archive.reset()
    restore.reset()
  }
  // The back's rule for a schedule (staff.service.ts): your own, or one of a
  // member you manage.
  const isMe = (member: Member) => member.userId === account.user.id
  const mayChangeSchedule = (member: Member) =>
    isMe(member) || roleManages(business.role, member.role)
  const mayAddSchedule = (member: Member) =>
    member.staffId === null && mayChangeSchedule(member)

  const queries = [members, invitations, staff]
  // A failed load: alone when there is nothing to show, above the list (and
  // the dialogs) when only a refetch failed.
  const loadFailed = queries.some((query) => query.isError) && (
    <div className={styles.failed}>
      <Typography variant="t4" color="red-300" role="alert">
        {t('team.loadFailed')}
      </Typography>
      <Button
        variant="ghost"
        colorScheme="black"
        loading={queries.some((query) => query.isFetching)}
        onClick={() =>
          queries.forEach((query) => query.isError && void query.refetch())
        }
      >
        {t('common.tryAgain')}
      </Button>
    </div>
  )

  if (!members.data || !invitations.data || !staff.data)
    return (
      loadFailed || <Spinner size="medium" aria-label={t('common.loading')} />
    )

  const archiveItem = (schedule: Staff, label: string) => ({
    key: 'archive',
    label,
    icon: RiArchiveLine,
    danger: true,
    onSelect: () => {
      resetErrors()
      setArchiving(schedule)
    },
  })

  // What the «⋯» of a member offers: their role and place in the team, for
  // those this account manages; no more clients, for them and for oneself.
  const memberItems = (member: Member, schedule?: Staff) => [
    ...(roleManages(business.role, member.role)
      ? [
          ...rolesManagedBy(business.role)
            .filter((role) => role !== member.role)
            .map((role) => ({
              key: role,
              label: t(`team.members.makeRole.${role}`),
              icon: role === 'ADMIN' ? RiShieldUserLine : RiUserStarLine,
              onSelect: () => {
                resetErrors()
                changeRole.mutate({
                  businessId: business.id,
                  userId: member.userId,
                  data: { role },
                })
              },
            })),
          {
            key: 'remove',
            label: t('team.members.remove'),
            icon: RiUserUnfollowLine,
            danger: true,
            onSelect: () => {
              resetErrors()
              setRemoving(member)
            },
          },
        ]
      : []),
    ...(schedule && mayChangeSchedule(member)
      ? [archiveItem(schedule, t('team.archive.stop'))]
      : []),
  ]

  const rows = teamRows(members.data, invitations.data, staff.data, {
    unnamed: t('team.invitations.unnamed'),
    language: i18n.language,
  })

  return (
    <>
      {loadFailed}
      {paymentRequiredCode(failed) ? (
        <PaymentRefusal error={failed} />
      ) : (
        failed && (
          <Typography variant="t4" color="red-300" role="alert">
            {changeErrorText(t, failed)}
          </Typography>
        )
      )}
      <ul className={styles.list} aria-label={t('team.title')}>
        {rows.map((row) => (
          <TeamRow
            key={row.id}
            row={row}
            hint={
              row.state === 'member' &&
              isMe(row.member) &&
              mayAddSchedule(row.member)
                ? t('team.selfMasterHint')
                : undefined
            }
            actions={
              row.state === 'invited' ? (
                <Button
                  variant="solid"
                  colorScheme="outline"
                  size="small"
                  loading={
                    revoke.isPending &&
                    revoke.variables.invitationId === row.invitation.id
                  }
                  onClick={() => {
                    resetErrors()
                    revoke.mutate({
                      businessId: business.id,
                      invitationId: row.invitation.id,
                    })
                  }}
                >
                  {t('team.invitations.revoke')}
                </Button>
              ) : row.state === 'noAccount' ? (
                <>
                  <Button
                    variant="solid"
                    colorScheme="outline"
                    size="small"
                    onClick={(event) =>
                      onInvite(row.staff, event.currentTarget)
                    }
                  >
                    {t('team.invitations.invite')}
                  </Button>
                  <RowMenu
                    returnFocus={menuButton}
                    label={t('team.members.actions', { name: row.name })}
                    disabled={busy}
                    items={[archiveItem(row.staff, t('team.archive.confirm'))]}
                  />
                </>
              ) : (
                <>
                  {mayAddSchedule(row.member) && (
                    <Button
                      variant="solid"
                      colorScheme={isMe(row.member) ? 'blue' : 'outline'}
                      size="small"
                      disabled={busy}
                      loading={
                        addSchedule.isPending &&
                        addSchedule.variables.data.userId === row.member.userId
                      }
                      onClick={() => {
                        resetErrors()
                        addSchedule.mutate({
                          businessId: business.id,
                          data: {
                            name: row.member.name,
                            userId: row.member.userId,
                          },
                        })
                      }}
                    >
                      {isMe(row.member)
                        ? t('team.selfMaster')
                        : t('team.members.addSchedule')}
                    </Button>
                  )}
                  {memberItems(row.member, row.schedule).length > 0 && (
                    <RowMenu
                      returnFocus={menuButton}
                      label={t('team.members.actions', {
                        name: row.member.name,
                      })}
                      disabled={busy}
                      loading={
                        changeRole.isPending &&
                        changeRole.variables.userId === row.member.userId
                      }
                      items={memberItems(row.member, row.schedule)}
                    />
                  )}
                </>
              )
            }
          />
        ))}
      </ul>
      <ArchivedList
        schedules={archivedSchedules(staff.data, i18n.language)}
        mayRestore={(schedule) => {
          const member = members.data.find(
            (each) => each.userId === schedule.userId,
          )
          return !member || mayChangeSchedule(member)
        }}
        restoring={restore.isPending ? restore.variables.staffId : undefined}
        disabled={busy}
        error={restore.error}
        onRestore={(schedule) => {
          resetErrors()
          restore.mutate({
            businessId: business.id,
            staffId: schedule.id,
            data: { archived: false },
          })
        }}
      />
      <Modal
        isVisible={!!removing}
        finalFocus={menuButton}
        title={t('team.members.removeTitle', { name: removing?.name })}
        onClose={() => setRemoving(undefined)}
        buttons={[
          {
            variant: 'ghost',
            colorScheme: 'grey',
            children: t('team.cancel'),
            onClick: () => setRemoving(undefined),
          },
          {
            variant: 'solid',
            colorScheme: 'red',
            children: t('team.members.remove'),
            loading: remove.isPending,
            onClick: () =>
              removing &&
              // Closed on any answer: the error shows above the list, and a
              // member gone meanwhile can't be removed again (review of #7).
              remove.mutate(
                { businessId: business.id, userId: removing.userId },
                { onSettled: () => setRemoving(undefined) },
              ),
          },
        ]}
      >
        <Typography variant="t3" component="p">
          {t('team.members.removeText', { business: business.name })}
        </Typography>
      </Modal>
      <ArchiveDialog
        staff={archiving}
        loading={archive.isPending}
        finalFocus={menuButton}
        onClose={() => setArchiving(undefined)}
        onConfirm={(schedule) =>
          // Closed on any answer, like the removal.
          archive.mutate(
            {
              businessId: business.id,
              staffId: schedule.id,
              data: { archived: true },
            },
            { onSettled: () => setArchiving(undefined) },
          )
        }
      />
    </>
  )
}
