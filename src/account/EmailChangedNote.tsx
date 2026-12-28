import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import styles from './EmailBanner.module.scss'

// After «Change the address»: where the letter is going, if one is — the back
// asks to confirm only when it can mail. It takes the focus (the dialog gives
// it to `ref`).
export function EmailChangedNote({
  email,
  sending,
  ref,
}: {
  email: string
  sending: boolean
  ref: Ref<HTMLSpanElement>
}) {
  const { t } = useTranslation()

  return (
    <Typography ref={ref} variant="t3" tabIndex={-1} className={styles.changed}>
      {sending
        ? t('account.emailBanner.changed', { email })
        : t('account.emailBanner.changedNoLetter')}
    </Typography>
  )
}
