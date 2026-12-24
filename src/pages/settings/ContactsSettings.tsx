import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'
import { LiveRegion } from 'ted-ui/LiveRegion/LiveRegion'
import { PhoneNumberField } from 'ted-ui/PhoneNumberField/PhoneNumberField'
import { Typography } from 'ted-ui/Typography'

import { getMeControllerMeQueryKey } from '@/api/account/account'
import { useBusinessControllerSetContacts } from '@/api/businesses/businesses'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { focusFirstInvalid } from '@/forms/focusFirstInvalid'
import { fieldErrorText } from '@/forms/fieldError'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import {
  type ContactsForm,
  contactsBody,
  contactsDefaults,
  contactsSchema,
} from './businessContactsForm'
import styles from './SettingsPage.module.scss'

// How a client reaches the business when online booking is off: a phone and a
// Telegram, both optional. Only on the settings page, which a master never
// reaches.
export function ContactsSettings() {
  const { t, i18n } = useTranslation()
  const business = useCurrentBusiness()
  const queryClient = useQueryClient()
  const titleId = useId()
  const hintId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const form = useForm<ContactsForm>({
    resolver: zodResolver(contactsSchema),
    defaultValues: contactsDefaults(business, i18n.language),
  })
  const country = useWatch({ control: form.control, name: 'country' })
  const phone = useWatch({ control: form.control, name: 'phone' })
  const errors = form.formState.errors
  useUnsavedInput(form.formState.isDirty)

  // The saved contacts can change under an open form (another window, a
  // refetch): an untouched form follows them, a touched one keeps its input.
  const savedKey = `${business.phone}|${business.telegram}`
  const [seen, setSeen] = useState(savedKey)
  if (seen !== savedKey) {
    setSeen(savedKey)
    if (!form.formState.isDirty)
      form.reset(contactsDefaults(business, i18n.language))
  }

  const save = useBusinessControllerSetContacts({
    mutation: {
      // The answer is the saved business: no need to wait for GET /me, and
      // what was typed while the request was on its way is not thrown away.
      onSuccess: (saved, { data }) => {
        void queryClient.invalidateQueries({
          queryKey: getMeControllerMeQueryKey(),
        })
        if (
          contactsBody(form.getValues()).phone === data.phone &&
          contactsBody(form.getValues()).telegram === data.telegram
        )
          form.reset(contactsDefaults(saved, i18n.language))
      },
    },
  })
  const failed = save.isError ? t('notify.failed') : ''
  const savedNote =
    save.isSuccess && !form.formState.isDirty
      ? t('settings.contacts.saved')
      : ''

  return (
    <form
      className={styles.section}
      noValidate
      ref={formRef}
      aria-labelledby={titleId}
      aria-describedby={hintId}
      onSubmit={(event) =>
        void form.handleSubmit(
          (values) => {
            save.mutate({ businessId: business.id, data: contactsBody(values) })
          },
          () => focusFirstInvalid(formRef.current),
        )(event)
      }
    >
      <div className={styles.head}>
        <Typography variant="h5" component="h2" id={titleId}>
          {t('settings.contacts.title')}
        </Typography>
        <Typography variant="t3" color="grey-500" id={hintId}>
          {t('settings.contacts.hint')}
        </Typography>
      </div>
      <div className={styles.contactFields}>
        <PhoneNumberField
          label={t('settings.contacts.phone')}
          colorScheme="white"
          size="medium"
          country={country}
          nationalNumber={phone}
          onCountryChange={(c) => {
            save.reset()
            form.setValue('country', c, { shouldDirty: true })
          }}
          onNationalNumberChange={(n) => {
            save.reset()
            form.setValue('phone', n, { shouldDirty: true })
          }}
          error={!!errors.phone}
          errorText={fieldErrorText(t, errors.phone)}
        />
        <Input
          label={t('settings.contacts.telegram')}
          placeholder="@username"
          fullWidth
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          error={!!errors.telegram}
          errorText={fieldErrorText(t, errors.telegram)}
          {...form.register('telegram', { onChange: () => save.reset() })}
        />
      </div>
      {save.isError && (
        <Typography variant="t4" color="red-300">
          {failed}
        </Typography>
      )}
      {savedNote && <Typography variant="t4">{savedNote}</Typography>}
      <LiveRegion
        message={failed || savedNote}
        politeness={failed ? 'assertive' : 'polite'}
      />
      <ActionBar flush>
        <Button
          type="submit"
          variant="solid"
          colorScheme="blue"
          fullWidth
          loading={save.isPending}
          disabled={!form.formState.isDirty}
        >
          {t('common.save')}
        </Button>
      </ActionBar>
    </form>
  )
}
