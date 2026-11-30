import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { AuthLayout } from './AuthLayout'
import authStyles from './AuthLayout.module.scss'

// A reset link that cannot work: not of the back's shape, or the back said
// unknown, expired or used (it gives one answer for all three).
export function ResetLinkGone({ reason }: { reason: 'invalid' | 'expired' }) {
  const { t } = useTranslation()
  return (
    <AuthLayout title={t(`auth.reset.${reason}Title`)}>
      <Typography variant="t3">{t(`auth.reset.${reason}Text`)}</Typography>
      <Typography variant="t4">
        <Link to="/forgot-password" className={authStyles.link}>
          {t('auth.reset.askAgain')}
        </Link>
      </Typography>
    </AuthLayout>
  )
}
