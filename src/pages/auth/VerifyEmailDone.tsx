import { Link } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { AuthLayout } from './AuthLayout'
import authStyles from './AuthLayout.module.scss'

// How the confirmation ended, with the way on. `focus`: it replaced the button
// just pressed, so the heading takes the focus.
export function VerifyEmailDone({
  outcome,
  focus = false,
}: {
  outcome: 'confirmed' | 'broken'
  focus?: boolean
}) {
  const { t } = useTranslation()
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) headingRef.current?.focus()
  }, [focus])

  return (
    <AuthLayout
      title={t(`auth.verify.${outcome}Title`)}
      headingRef={headingRef}
    >
      {outcome === 'broken' && (
        <Typography variant="t3">{t('auth.verify.brokenText')}</Typography>
      )}
      <ActionBar className={authStyles.actions}>
        <Button
          variant="solid"
          colorScheme="blue"
          fullWidth
          nativeButton={false}
          role="link"
          render={<Link to="/today" />}
        >
          {t('auth.verify.openCabinet')}
        </Button>
      </ActionBar>
    </AuthLayout>
  )
}
