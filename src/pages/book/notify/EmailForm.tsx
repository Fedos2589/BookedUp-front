import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'

import { usePublicBookingControllerEmailOn } from '@/api/public-booking/public-booking'
import { ApiError } from '@/apiFetch'
import { fieldErrorText } from '@/forms/fieldError'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import { type EmailForm as Values, emailSchema } from './emailAddress'
import type { Language } from '@/language'
import styles from './NotifyMe.module.scss'
import type { RowMutation } from './rowMutation'

type Props = {
  token: string
  locale: Language
  mutation: RowMutation
  onSaved: () => void
  onCancel: () => void
}

// The address to send reminders to. A 400 is the back's own check of it.
export function EmailForm({
  token,
  locale,
  mutation,
  onSaved,
  onCancel,
}: Props) {
  const { t } = useTranslation()
  const form = useForm<Values>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  })
  const { errors } = form.formState
  useUnsavedInput(form.formState.isDirty)

  const emailOn = usePublicBookingControllerEmailOn({
    mutation: {
      ...mutation,
      onError: (error) => {
        if (error instanceof ApiError && error.status === 400)
          form.setError(
            'email',
            { message: 'validation.email' },
            { shouldFocus: true },
          )
        else mutation.onError(error)
      },
    },
  })

  return (
    <form
      className={styles.emailForm}
      noValidate
      onSubmit={form.handleSubmit((data) =>
        emailOn.mutate(
          { token, data: { ...data, locale } },
          // After the hook's onSettled has refetched the booking: until then the
          // switch keeps waiting instead of showing «off».
          { onSuccess: onSaved },
        ),
      )}
    >
      <Input
        label={t('notify.email')}
        type="email"
        autoComplete="email"
        fullWidth
        error={!!errors.email}
        errorText={fieldErrorText(t, errors.email)}
        {...form.register('email')}
      />
      <div className={styles.emailActions}>
        <Button
          type="submit"
          variant="solid"
          colorScheme="blue"
          loading={emailOn.isPending}
        >
          {t('notify.save')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          colorScheme="grey"
          onClick={onCancel}
        >
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  )
}
