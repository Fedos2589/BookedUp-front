import { Link } from '@tanstack/react-router'
import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'

import type { CabinetLink } from '@/business/cabinetLinks'
import styles from './CabinetNav.module.scss'

// The cabinet's navigation: a row of kit nav buttons in the header on a
// desktop, full-width rows with icons in the burger's sheet, a divider
// between the daily links and the setup ones. Nothing at all without links:
// an empty landmark would still be announced.
export function CabinetNav({
  links,
  sheet,
  className,
  onNavigate,
}: {
  links: CabinetLink[]
  sheet?: boolean
  className: string
  onNavigate?: () => void
}) {
  const { t } = useTranslation()
  if (links.length === 0) return null

  return (
    <nav className={className} aria-label={t('cabinet.navigation')}>
      {links.map(({ to, label, icon: Icon, group }, index) => (
        <Fragment key={to}>
          {sheet && index > 0 && links[index - 1].group !== group && (
            <hr className={styles.divider} />
          )}
          <Button
            variant="nav"
            size={sheet ? 'large' : 'small'}
            fullWidth={sheet}
            align={sheet ? 'left' : undefined}
            onClick={onNavigate}
            nativeButton={false}
            role="link"
            render={<Link to={to} activeOptions={{ exact: to === '/today' }} />}
          >
            {sheet && <Icon aria-hidden size={20} />}
            {t(label)}
          </Button>
        </Fragment>
      ))}
    </nav>
  )
}
