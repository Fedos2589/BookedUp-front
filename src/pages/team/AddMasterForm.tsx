import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Input } from 'ted-ui/Input'
import { Typography } from 'ted-ui/Typography'
import { z } from 'zod'

import { useStaffControllerCreate } from '@/api/staff/staff'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { fieldErrorText } from '@/forms/fieldError'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import { changeErrorText, useReloadTeam } from './teamChanges'
import styles from './Team.module.scss'

// The back's rules for a name (staff.schema.ts): trimmed, 1 to 100.
const addSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .max(100, 'validation.tooLong'),
})

type AddForm = z.infer<typeof addSchema>

// Adds a master the business books clients to without an account: a schedule
// by name. Invited from the list afterwards, it gets linked to whoever
// accepts.
export function AddMasterForm() {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const form = useForm<AddForm>({
    resolver: zodResolver(addSchema),
    defaultValues: { name: '' },
  })
  const add = useStaffControllerCreate({
    mutation: {
      onSettled: useReloadTeam(),
      onSuccess: () => form.reset(),
    },
  })
  // Typed input holds back a new app version's reload (src/pwa).
  useUnsavedInput(form.formState.isDirty)

  return (
    <section className={styles.section} aria-label={t('team.staff.title')}>
      <form
        className={styles.addForm}
        noValidate
        onSubmit={form.handleSubmit((data) =>
          add.mutate({ businessId: business.id, data }),
        )}
      >
        <Input
          label={t('team.staff.name')}
          className={styles.addName}
          error={!!form.formState.errors.name}
          errorText={fieldErrorText(t, form.formState.errors.name)}
          {...form.register('name')}
        />
        <Button
          type="submit"
          className={styles.addButton}
          variant="solid"
          colorScheme="blue"
          loading={add.isPending}
        >
          {t('team.staff.add')}
        </Button>
      </form>
      {add.isError && (
        <Typography variant="t4" color="red-300" role="alert">
          {changeErrorText(t, add.error)}
        </Typography>
      )}
    </section>
  )
}
