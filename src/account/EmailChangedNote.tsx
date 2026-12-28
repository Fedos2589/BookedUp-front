import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import styles from './EmailBanner.module.scss'

// After «Change the address»: where the letter is going. It takes the focus
// (the dialog gives it to `ref`).
export function EmailChangedNote({
  email,
  ref,
}: {
  email: string
  ref: Ref<HTMLSpanElement>
}) {
  const { t } = useTranslation()

  return (
    <Typography ref={ref} variant="t3" tabIndex={-1} className={styles.changed}>
      {t('account.emailBanner.changed', { email })}
    </Typography>
  )
}
