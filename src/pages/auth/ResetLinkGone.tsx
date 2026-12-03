import { Link } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { AuthLayout } from './AuthLayout'
import authStyles from './AuthLayout.module.scss'

// A reset link that cannot work: not of the back's shape, or the back said
// unknown, expired or used (it gives one answer for all three).
export function ResetLinkGone({ reason }: { reason: 'invalid' | 'expired' }) {
  const { t } = useTranslation()
  // «Expired» replaces the form just submitted: focus goes to its heading. An
  // invalid link is the page itself and keeps the browser's own focus.
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (reason === 'expired') headingRef.current?.focus()
  }, [reason])
  return (
    <AuthLayout title={t(`auth.reset.${reason}Title`)} headingRef={headingRef}>
      <Typography variant="t3">{t(`auth.reset.${reason}Text`)}</Typography>
      <ActionBar className={authStyles.actions}>
        <Button
          variant="solid"
          colorScheme="blue"
          fullWidth
          nativeButton={false}
          role="link"
          render={<Link to="/forgot-password" />}
        >
          {t('auth.reset.askAgain')}
        </Button>
      </ActionBar>
    </AuthLayout>
  )
}
