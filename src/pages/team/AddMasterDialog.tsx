import { zodResolver } from '@hookform/resolvers/zod'
import { type ComponentProps, useId } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Input } from 'ted-ui/Input'
import { Modal } from 'ted-ui/Modal'
import { Typography } from 'ted-ui/Typography'
import { z } from 'zod'

import { useStaffControllerCreate } from '@/api/staff/staff'
import { PaymentRefusal } from '@/billing/PaymentRefusal'
import { paymentRequiredCode } from '@/billing/paymentRequired'
import { useCurrentBusiness } from '@/business/currentBusiness'
import { fieldErrorText } from '@/forms/fieldError'
import { useUnsavedInput } from '@/pwa/unsavedInput'
import styles from './Team.module.scss'
import { masterAddedToast } from './masterAddedToast'
import { changeErrorText, useReloadTeam } from './teamChanges'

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
export function AddMasterDialog({
  open,
  onClose,
  finalFocus,
}: {
  open: boolean
  onClose: () => void
  finalFocus?: ComponentProps<typeof Modal>['finalFocus']
}) {
  const { t } = useTranslation()
  const business = useCurrentBusiness()
  const formId = useId()
  const form = useForm<AddForm>({
    resolver: zodResolver(addSchema),
    defaultValues: { name: '' },
  })
  const navigate = useNavigate()
  const add = useStaffControllerCreate({
    mutation: { onSettled: useReloadTeam() },
  })
  // Typed input holds back a new app version's reload (src/pwa).
  useUnsavedInput(form.formState.isDirty)

  const close = () => {
    onClose()
    form.reset()
    add.reset()
  }

  return (
    <Modal
      isVisible={open}
      title={t('team.add.masterTitle')}
      onClose={close}
      finalFocus={finalFocus}
      buttons={[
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
          loading: add.isPending,
          children: t('team.staff.add'),
        },
      ]}
    >
      <form
        id={formId}
        className={styles.form}
        noValidate
        onSubmit={form.handleSubmit((data) =>
          add.mutate(
            { businessId: business.id, data },
            {
              onSuccess: (created) => {
                close()
                masterAddedToast(
                  t,
                  created.id,
                  () =>
                    void navigate({
                      to: '/schedule',
                      search: { staffId: created.id },
                    }),
                )
              },
            },
          ),
        )}
      >
        <Input
          label={t('team.staff.name')}
          fullWidth
          error={!!form.formState.errors.name}
          errorText={fieldErrorText(t, form.formState.errors.name)}
          {...form.register('name')}
        />
        {paymentRequiredCode(add.error) ? (
          <PaymentRefusal error={add.error} />
        ) : (
          add.isError && (
            <Typography variant="t4" color="red-300" role="alert">
              {changeErrorText(t, add.error)}
            </Typography>
          )
        )}
      </form>
    </Modal>
  )
}
