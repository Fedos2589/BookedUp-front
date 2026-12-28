import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { type RefObject, useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'
import { Modal } from 'ted-ui/Modal'
import { Typography } from 'ted-ui/Typography'

import {
  getMeControllerMeQueryKey,
  useMeControllerChangeEmail,
} from '@/api/account/account'
import type { MeControllerMe200 } from '@/api/generated.schemas'
import { fieldErrorText } from '@/forms/fieldError'
import { PasswordInput } from '@/forms/PasswordInput'
import { authErrorText } from '@/pages/auth/authErrorText'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import styles from './EmailBanner.module.scss'
import { type ChangeEmailForm, changeEmailSchema } from './changeEmailForm'
import { CONFLICT_TEXT, conflictField } from './emailConflict'

// «Change the address» and its dialog.
export function ChangeEmail({
  email,
  changedRef,
  onOpen,
  onChanged,
}: {
  email: string
  // What says the address was changed: it takes the focus then.
  changedRef: RefObject<HTMLElement | null>
  onOpen: () => void
  onChanged: (email: string) => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const formId = useId()
  const form = useForm<ChangeEmailForm>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { email: '', password: '' },
  })
  const change = useMeControllerChangeEmail({
    mutation: {
      // The new address goes into the cache at once: it is what the messages
      // about it are checked against, even when /me then cannot be read.
      onSuccess: (_, { data }) => {
        queryClient.setQueryData<MeControllerMe200>(
          getMeControllerMeQueryKey(),
          (me) =>
            me && {
              ...me,
              // The back keeps addresses in lower case.
              user: { ...me.user, email: data.email.toLowerCase() },
            },
        )
        return queryClient.invalidateQueries({
          queryKey: getMeControllerMeQueryKey(),
        })
      },
    },
  })
  // Typed input holds back a new app version's reload (src/pwa).
  useUnsavedInput(form.formState.isDirty)

  const close = () => {
    setOpen(false)
    form.reset()
    change.reset()
  }
  // Closing while the request is on its way would not stop it, only lose what
  // it answers.
  const dismiss = () => {
    if (!change.isPending) close()
  }
  const { errors } = form.formState
  const refused = conflictField(change.error)

  return (
    <>
      <Button
        ref={trigger}
        type="button"
        variant="ghost"
        colorScheme="black"
        onClick={() => {
          onOpen()
          setOpen(true)
        }}
      >
        {t('account.changeEmail.title')}
      </Button>
      <Modal
        isVisible={open}
        title={t('account.changeEmail.title')}
        onClose={dismiss}
        finalFocus={() => changedRef.current ?? trigger.current}
        buttons={[
          {
            variant: 'ghost',
            colorScheme: 'grey',
            children: t('common.cancel'),
            onClick: dismiss,
            disabled: change.isPending,
          },
          {
            variant: 'solid',
            colorScheme: 'blue',
            type: 'submit',
            form: formId,
            loading: change.isPending,
            children: t('common.save'),
          },
        ]}
      >
        <form
          id={formId}
          className={styles.form}
          noValidate
          onSubmit={form.handleSubmit((data) =>
            change.mutate(
              { data },
              {
                onSuccess: () => {
                  // The same address: the back changes and mails nothing.
                  if (data.email.toLowerCase() !== email.toLowerCase())
                    onChanged(data.email)
                  close()
                },
                // Said at the field and focused, gone once it is edited.
                onError: (error) => {
                  const field = conflictField(error)
                  if (!field) return
                  form.setError(
                    field,
                    { message: CONFLICT_TEXT[field] },
                    { shouldFocus: true },
                  )
                },
              },
            ),
          )}
        >
          <Input
            type="email"
            label={t('account.changeEmail.email')}
            autoComplete="email"
            fullWidth
            error={!!errors.email}
            errorText={fieldErrorText(t, errors.email)}
            {...form.register('email')}
          />
          <PasswordInput
            label={t('account.changeEmail.password')}
            autoComplete="current-password"
            fullWidth
            error={!!errors.password}
            errorText={fieldErrorText(t, errors.password)}
            {...form.register('password')}
          />
          {change.isError && !refused && (
            <Typography variant="t4" color="red-300" role="alert">
              {authErrorText(t, change.error)}
            </Typography>
          )}
        </form>
      </Modal>
    </>
  )
}
