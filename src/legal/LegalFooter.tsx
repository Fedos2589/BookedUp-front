import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import styles from './LegalFooter.module.scss'
import { LegalLinks } from './LegalLinks'
import { SELLER } from './seller'

// Who sells the service and the legal documents, under every public page. On a
// booking page `businessName` also says whose clients' data it is.
export function LegalFooter({ businessName }: { businessName?: string }) {
  const { t } = useTranslation()
  return (
    <footer className={styles.footer}>
      {businessName && (
        <Typography variant="t4" color="grey-500" component="p">
          {t('legal.onBehalf', { business: businessName })}
        </Typography>
      )}
      <div className={styles.row}>
        <LegalLinks className={styles.documents} variant="link" />
        <Button variant="link" href={`mailto:${SELLER.email}`}>
          {SELLER.email}
        </Button>
      </div>
      <Typography variant="t4" color="grey-500" component="p">
        {SELLER.name}. {SELLER.registry}. {SELLER.address}.
      </Typography>
    </footer>
  )
}
