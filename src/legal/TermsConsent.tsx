import { Trans } from 'react-i18next'
import { Typography } from 'ted-ui/Typography'

import { ConsentLink } from './ConsentLink'
import styles from './TermsConsent.module.scss'

// Consent is the sentence itself, no checkbox: the form sends the Terms'
// version it showed (TERMS_VERSION). Links open a new tab, so the typed form
// stays.
export function TermsConsent() {
  return (
    <Typography
      variant="t4"
      color="grey-500"
      component="p"
      className={styles.consent}
    >
      <Trans
        i18nKey="legal.consent"
        components={{
          terms: <ConsentLink doc="terms" />,
          privacy: <ConsentLink doc="privacy" />,
        }}
      />
    </Typography>
  )
}
