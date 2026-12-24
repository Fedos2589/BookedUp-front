import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { ActionBar } from 'ted-ui/ActionBar'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import authStyles from '@/pages/auth/AuthLayout.module.scss'
import { AuthLayout } from '@/pages/auth/AuthLayout'

// A link that no longer works: used, revoked, expired, or no token at all.
// Signed in: on to the cabinet; a guest: to sign in.
export function InvitationGone({ signedIn = false }: { signedIn?: boolean }) {
  const { t } = useTranslation()
  return (
    <AuthLayout title={t('invite.goneTitle')}>
      <Typography variant="t3">{t('invite.goneText')}</Typography>
      <ActionBar className={authStyles.actions}>
        <Button
          fullWidth
          variant="solid"
          colorScheme="blue"
          nativeButton={false}
          role="link"
          render={<Link to={signedIn ? '/today' : '/sign-in'} />}
        >
          {signedIn ? t('invite.openCabinet') : t('auth.signIn.submit')}
        </Button>
      </ActionBar>
    </AuthLayout>
  )
}
