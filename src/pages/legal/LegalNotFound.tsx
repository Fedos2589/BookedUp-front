import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { LEGAL_DOCUMENTS } from '@/legal/documents'
import styles from './LegalPage.module.scss'

// /legal/<something else>: the documents that do exist.
export function LegalNotFound() {
  const { t } = useTranslation()
  return (
    <main className={styles.page}>
      <div className={styles.column}>
        <Typography variant="h3" component="h1">
          {t('legal.notFound')}
        </Typography>
        {LEGAL_DOCUMENTS.map((document) => (
          <Button
            key={document.slug}
            variant="ghost"
            className={styles.start}
            colorScheme="blue"
            render={<Link to="/legal/$doc" params={{ doc: document.slug }} />}
            nativeButton={false}
            role="link"
          >
            {t(document.titleKey)}
          </Button>
        ))}
      </div>
    </main>
  )
}
