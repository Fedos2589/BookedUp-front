import { useCanGoBack, useParams, useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { calendarDateLabel } from '@/dates'
import { legalDocument } from '@/legal/documents'
import { LegalFooter } from '@/legal/LegalFooter'
import { legalHtml } from './content'
import { LegalNotFound } from './LegalNotFound'
import { linkedDocument } from './linkedDocument'
import styles from './LegalPage.module.scss'

// One legal document, open to anyone. The texts are in English and English is
// binding; only the page around them follows the app's language.
export function LegalPage() {
  const { t, i18n } = useTranslation()
  const { doc } = useParams({ from: '/legal/$doc' })
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const found = legalDocument(doc)
  if (!found) return <LegalNotFound />

  return (
    <>
      <title>{`${t(found.titleKey)} · BookedUp`}</title>
      <main className={styles.page}>
        <article className={styles.column}>
          {canGoBack && (
            <Button
              variant="ghost"
              colorScheme="blue"
              size="small"
              className={styles.start}
              onClick={() => router.history.back()}
            >
              {t('legal.back')}
            </Button>
          )}
          <Typography variant="h2" component="h1">
            {t(found.titleKey)}
          </Typography>
          <Typography variant="t3" color="grey-500">
            {t('legal.effective', {
              date: calendarDateLabel(found.version, i18n.language),
            })}
          </Typography>
          {i18n.language !== 'en' && (
            <Typography variant="t3" color="grey-500">
              {t('legal.englishOnly')}
            </Typography>
          )}
          <div
            className={styles.prose}
            lang="en"
            // The links are plain <a> from Markdown: without this the browser
            // loads the app anew and «Back» is lost.
            onClick={(event) => {
              const slug = linkedDocument(event)
              if (!slug) return
              event.preventDefault()
              void router.navigate({ to: '/legal/$doc', params: { doc: slug } })
            }}
            dangerouslySetInnerHTML={{ __html: legalHtml(found.slug) }}
          />
        </article>
      </main>
      <LegalFooter />
    </>
  )
}
