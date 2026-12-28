import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'

import { LEGAL_DOCUMENTS } from './documents'

// The five documents: under the public pages, in the cabinet's menu and in its
// settings. They open a new tab: in the same one the page would lose «You are
// booked» and whatever was typed into a form.
export function LegalLinks({
  className,
  variant = 'ghost',
}: {
  className: string
  variant?: 'ghost' | 'link'
}) {
  const { t } = useTranslation()
  return (
    <nav className={className} aria-label={t('legal.documents')}>
      {LEGAL_DOCUMENTS.map((document) => (
        <Button
          key={document.slug}
          variant={variant}
          colorScheme="grey"
          size="small"
          nativeButton={false}
          role="link"
          render={
            <Link
              to="/legal/$doc"
              params={{ doc: document.slug }}
              target="_blank"
              rel="noopener"
            />
          }
        >
          {t(document.titleKey)}
        </Button>
      ))}
    </nav>
  )
}
