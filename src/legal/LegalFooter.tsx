import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import styles from './LegalFooter.module.scss'
import { LegalLinks } from './LegalLinks'
import { SELLER } from './seller'

// Who sells the service and the legal documents, under every public page. On a
// booking page `businessName` also says whose clients' data it is (its link
// opens a new tab for the same reason as LegalLinks).
export function LegalFooter({ businessName }: { businessName?: string }) {
  const { t } = useTranslation()
  return (
    <footer className={styles.footer}>
      {businessName && (
        <div className={styles.row}>
          <Typography variant="t4" color="grey-500">
            {t('legal.onBehalf', { business: businessName })}
          </Typography>
          <Button
            variant="ghost"
            colorScheme="blue"
            size="small"
            nativeButton={false}
            role="link"
            render={
              <Link
                to="/legal/$doc"
                params={{ doc: 'privacy' }}
                target="_blank"
                rel="noopener"
              />
            }
          >
            {t('legal.docs.privacy')}
          </Button>
        </div>
      )}
      <LegalLinks className={styles.row} />
      <Typography variant="t4" color="grey-500" component="p">
        {SELLER.name}. {SELLER.registry}. {SELLER.address}.
      </Typography>
      <Button
        variant="ghost"
        colorScheme="grey"
        size="small"
        href={`mailto:${SELLER.email}`}
      >
        {SELLER.email}
      </Button>
    </footer>
  )
}
