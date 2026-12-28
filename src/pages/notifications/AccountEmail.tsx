import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { ChangeEmail } from '@/account/ChangeEmail'
import { EmailChangedNote } from '@/account/EmailChangedNote'
import styles from './Notifications.module.scss'

// The account's address, to change at any time: the banner's button goes away
// once the address is confirmed.
export function AccountEmail({
  email,
  confirmEmail,
}: {
  email: string
  confirmEmail: boolean
}) {
  const { t } = useTranslation()
  const titleId = useId()
  const [changedTo, setChangedTo] = useState<string>()
  const changedRef = useRef<HTMLSpanElement>(null)

  return (
    <section className={styles.account} aria-labelledby={titleId}>
      <Typography variant="h5" component="h2" id={titleId}>
        {t('notifications.accountEmail')}
      </Typography>
      <Typography variant="t2" className={styles.address}>
        {email}
      </Typography>
      <ChangeEmail
        email={email}
        changedRef={changedRef}
        onOpen={() => setChangedTo(undefined)}
        onChanged={setChangedTo}
      />
      {changedTo?.toLowerCase() === email && (
        <EmailChangedNote
          ref={changedRef}
          email={email}
          sending={confirmEmail}
        />
      )}
    </section>
  )
}
