import { RiLogoutBoxRLine } from '@remixicon/react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useSignOut } from '@/auth/useSignOut'
import styles from './SignOut.module.scss'

// «Sign out» (the header's, and the no-business screen's): ends the session and
// goes to sign in. `centered` puts a failure message under the button, not at
// the header's right edge.
export function SignOut({ centered }: { centered?: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const signOut = useSignOut({
    // Everything cached belongs to the account that just left.
    onSuccess: async () => {
      queryClient.clear()
      await navigate({ to: '/sign-in' })
    },
  })

  return (
    <div className={centered ? styles.centered : styles.signOut}>
      <Button
        variant="ghost"
        colorScheme="grey"
        loading={signOut.isPending}
        onClick={signOut.leave}
      >
        <RiLogoutBoxRLine size={16} aria-hidden />
        {t('cabinet.signOut')}
      </Button>
      {signOut.isError && (
        <Typography variant="t4" color="red-300" role="alert">
          {t('auth.failed')}
        </Typography>
      )}
    </div>
  )
}
