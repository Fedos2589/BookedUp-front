import { RiMailLine } from '@remixicon/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { usePublicBookingControllerEmailOff } from '@/api/public-booking/public-booking'
import type { Language } from '@/language'
import { ChannelRow } from '@/notify/ChannelRow'
import { EmailForm } from './EmailForm'
import type { RowMutation } from './rowMutation'

type Props = {
  token: string
  locale: Language
  // The booking's address, masked; null while it is off.
  email: string | null
  mutation: RowMutation
}

// Email: turning it on opens the address field and the switch waits for it;
// once saved it is on with the masked address, cancelled it is off again.
export function EmailRow({ token, locale, email, mutation }: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const switchRef = useRef<HTMLButtonElement>(null)
  const emailOff = usePublicBookingControllerEmailOff({ mutation })
  const label = t('notify.email')
  return (
    <ChannelRow
      icon={<RiMailLine size={20} />}
      label={label}
      address={email ?? undefined}
      on={email !== null}
      switchRef={switchRef}
      // The open field is the follow-up the switch waits for; once the booking
      // says the address is saved (also from another tab) there is nothing to wait for.
      pending={(open && email === null) || emailOff.isPending}
      onTurnOn={() => setOpen(true)}
      onTurnOff={() => emailOff.mutate({ token })}
    >
      {open && (
        <EmailForm
          token={token}
          locale={locale}
          mutation={mutation}
          onSaved={() => setOpen(false)}
          onCancel={() => {
            setOpen(false)
            // The button that had the focus goes away with the field.
            switchRef.current?.focus()
          }}
        />
      )}
    </ChannelRow>
  )
}
