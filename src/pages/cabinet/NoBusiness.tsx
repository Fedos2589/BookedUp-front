import { RiBuilding2Line } from '@remixicon/react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from 'ted-ui/EmptyState'

import { SignOut } from '@/app/SignOut'
import styles from './Cabinet.module.scss'

// The account was removed from its last business. A new invitation link
// brings it back; until then, signing out is all there is to do.
export function NoBusiness() {
  const { t } = useTranslation()

  return (
    <main className={styles.centered}>
      <EmptyState
        icon={<RiBuilding2Line size={32} />}
        headingLevel={1}
        title={t('cabinet.noBusiness.title')}
        text={t('cabinet.noBusiness.text')}
      >
        <SignOut />
      </EmptyState>
    </main>
  )
}
