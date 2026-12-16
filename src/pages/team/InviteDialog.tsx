import { zodResolver } from '@hookform/resolvers/zod'
import { type ComponentProps, useId, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Input } from 'ted-ui/Input'
import { Modal } from 'ted-ui/Modal'
import { Radio } from 'ted-ui/Radio/Radio'
import { Typography } from 'ted-ui/Typography'
import { z } from 'zod'

import { useInvitationsControllerCreate } from '@/api/invitations/invitations'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { rolesManagedBy } from '@/business/roles'
import { dateTimeIn } from '@/dates'
import { fieldErrorText } from '@/forms/fieldError'
import { RadioFieldset } from '@/forms/RadioFieldset'
import { CopyLink } from '@/forms/CopyLink'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import type { Staff } from './teamRows'
import { changeErrorText, useReloadTeam } from './teamChanges'
import styles from './Team.module.scss'

// The back's rules for the note (invitations.schema.ts): trimmed, up to 100.
const inviteSchema = z.object({
  role: z.enum(['ADMIN', 'MASTER']),
  note: z.string().trim().max(100, 'validation.tooLong'),
})

type InviteForm = z.infer<typeof inviteSchema>

// Creates an invitation and shows its link, once: the back keeps only the
// token's hash, so a link closed unseen is revoked and made again.
// `staff`: a schedule without an account, linked to whoever accepts.
export function InviteDialog({
  open,
  staff,
  onClose,
  finalFocus,
}: {
  open: boolean
  staff?: Staff
  onClose: () => void
  finalFocus?: ComponentProps<typeof Modal>['finalFocus']
}) {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()
  const roles = rolesManagedBy(business.role)
  const formId = useId()
  const form = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    // A master is who gets invited most; an admin may invite no one else.
    defaultValues: { role: 'MASTER', note: '' },
  })
  const [link, setLink] = useState<{ url: string; expiresAt: string }>()
  // The link has left the page (copied or shared), or the person said to close
  // without it: Done may close at once. `asking`: the question is on screen.
  const [sent, setSent] = useState(false)
  const [asking, setAsking] = useState(false)
  // The team reloads after any answer; the link goes only to the dialog that
  // asked for it (see the submit below).
  const create = useInvitationsControllerCreate({
    mutation: { onSettled: useReloadTeam() },
  })
  // Typed input holds back a new app version's reload (src/pwa), and so does
  // a link on screen: it exists nowhere else (review of #7).
  useUnsavedInput(form.formState.isDirty || !!link)

  const close = () => {
    onClose()
    form.reset()
    create.reset()
    setLink(undefined)
    setSent(false)
    setAsking(false)
  }
  const until =
    link &&
    dateTimeIn(new Date(link.expiresAt), business.timeZone, i18n.language)

  return (
    <Modal
      isVisible={open}
      title={t('team.invite.title')}
      subtitle={staff && t('team.invite.forSchedule', { name: staff.name })}
      // The cross, Escape and a tap beside the dialog ask like «Done» does.
      onClose={link && !sent && !asking ? () => setAsking(true) : close}
      finalFocus={finalFocus}
      buttons={
        !link
          ? [
              {
                variant: 'ghost',
                colorScheme: 'grey',
                children: t('team.cancel'),
                onClick: close,
              },
              {
                variant: 'solid',
                colorScheme: 'blue',
                type: 'submit',
                form: formId,
                loading: create.isPending,
                children: t('team.invite.create'),
              },
            ]
          : asking
            ? [
                {
                  variant: 'ghost',
                  colorScheme: 'grey',
                  children: t('team.invite.showLink'),
                  onClick: () => setAsking(false),
                },
                {
                  variant: 'solid',
                  colorScheme: 'blue',
                  children: t('team.invite.closeWithout'),
                  onClick: close,
                },
              ]
            : [
                {
                  variant: 'solid',
                  colorScheme: 'blue',
                  children: t('team.invite.done'),
                  onClick: sent ? close : () => setAsking(true),
                },
              ]
      }
    >
      {link && asking ? (
        <Typography variant="t3" component="p">
          {t('team.invite.closeAsk')}
        </Typography>
      ) : link ? (
        <div className={styles.form}>
          <Typography variant="t3" component="p">
            {until
              ? t('team.invite.sendUntil', { date: until })
              : t('team.invite.send')}
          </Typography>
          <CopyLink
            url={link.url}
            label={t('team.invite.link')}
            onSent={() => setSent(true)}
          />
        </div>
      ) : (
        <form
          id={formId}
          className={styles.form}
          noValidate
          onSubmit={form.handleSubmit(({ role, note }) =>
            create.mutate(
              {
                businessId: business.id,
                data: {
                  role,
                  ...(note && { note }),
                  ...(staff && { staffId: staff.id }),
                },
              },
              // A callback of this call, not of the hook: close() resets the
              // mutation, and an answer arriving after it is not shown in the
              // next opening of the dialog (review of #7).
              {
                onSuccess: ({ link: url, invitation }) =>
                  setLink({ url, expiresAt: invitation.expiresAt }),
              },
            ),
          )}
        >
          {roles.length > 1 && (
            <Controller
              control={form.control}
              name="role"
              render={({ field }) => (
                <RadioFieldset
                  legend={t('team.invite.role')}
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  {roles.map((role) => (
                    <div key={role}>
                      <Radio
                        value={role}
                        label={t(`team.role.${role}`)}
                        aria-describedby={`${formId}-${role}`}
                      />
                      <Typography
                        variant="t4"
                        component="p"
                        color="grey-500"
                        id={`${formId}-${role}`}
                        className={styles.roleHint}
                      >
                        {t(`team.invite.roleHint.${role}`)}
                      </Typography>
                    </div>
                  ))}
                </RadioFieldset>
              )}
            />
          )}
          <Input
            label={t('team.invite.note')}
            fullWidth
            error={!!form.formState.errors.note}
            errorText={fieldErrorText(t, form.formState.errors.note)}
            {...form.register('note')}
          />
          {create.isError && (
            <Typography variant="t4" color="red-300" role="alert">
              {changeErrorText(t, create.error)}
            </Typography>
          )}
        </form>
      )}
    </Modal>
  )
}
