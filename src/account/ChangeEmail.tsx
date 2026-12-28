import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'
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
import { ApiError } from '@/apiFetch'
import { fieldErrorText } from '@/forms/fieldError'
import { PasswordInput } from '@/forms/PasswordInput'
import { authErrorText } from '@/pages/auth/authErrorText'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import styles from './EmailBanner.module.scss'
import { type ChangeEmailForm, changeEmailSchema } from './changeEmailForm'

// «Change the address» and its dialog: for an address typed wrong at sign-up.
export function ChangeEmail() {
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
      onSuccess: () =>
        queryClient.invalidateQueries({
          queryKey: getMeControllerMeQueryKey(),
        }),
    },
  })
  // Typed input holds back a new app version's reload (src/pwa).
  useUnsavedInput(form.formState.isDirty)

  const close = () => {
    setOpen(false)
    form.reset()
    change.reset()
  }
  const { errors } = form.formState
  const conflict =
    change.error instanceof ApiError && change.error.status === 409
      ? (change.error.body as { field?: string }).field
      : undefined

  return (
    <>
      <Button
        ref={trigger}
        type="button"
        variant="ghost"
        colorScheme="black"
        onClick={() => setOpen(true)}
      >
        {t('account.changeEmail.title')}
      </Button>
      <Modal
        isVisible={open}
        title={t('account.changeEmail.title')}
        onClose={close}
        finalFocus={trigger}
        buttons={[
          {
            variant: 'ghost',
            colorScheme: 'grey',
            children: t('account.changeEmail.cancel'),
            onClick: close,
          },
          {
            variant: 'solid',
            colorScheme: 'blue',
            type: 'submit',
            form: formId,
            loading: change.isPending,
            children: t('account.changeEmail.save'),
          },
        ]}
      >
        <form
          id={formId}
          className={styles.form}
          noValidate
          onSubmit={form.handleSubmit((data) =>
            change.mutate({ data }, { onSuccess: close }),
          )}
        >
          <Input
            type="email"
            label={t('account.changeEmail.email')}
            autoComplete="email"
            fullWidth
            error={!!errors.email || conflict === 'email'}
            errorText={
              fieldErrorText(t, errors.email) ??
              (conflict === 'email'
                ? t('account.changeEmail.emailTaken')
                : undefined)
            }
            {...form.register('email')}
          />
          <PasswordInput
            label={t('account.changeEmail.password')}
            autoComplete="current-password"
            fullWidth
            error={!!errors.password || conflict === 'password'}
            errorText={
              fieldErrorText(t, errors.password) ??
              (conflict === 'password'
                ? t('account.changeEmail.wrongPassword')
                : undefined)
            }
            {...form.register('password')}
          />
          {change.isError && !conflict && (
            <Typography variant="t4" color="red-300" role="alert">
              {authErrorText(t, change.error)}
            </Typography>
          )}
        </form>
      </Modal>
    </>
  )
}
