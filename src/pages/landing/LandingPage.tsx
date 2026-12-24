import { Link, useLocation } from '@tanstack/react-router'
import {
  RiCalendarLine,
  RiGroupLine,
  RiNotification3Line,
  RiSmartphoneLine,
  RiTeamLine,
  RiUserLine,
} from '@remixicon/react'
import { useTranslation } from 'react-i18next'
import { Button } from 'ted-ui/Button'
import { Typography } from 'ted-ui/Typography'

import { useMeControllerMe } from '@/api/account/account'
import { sessionCheckOptions } from '@/auth/session'
import { landingLanguage } from '@/language'
import { LegalFooter } from '@/legal/LegalFooter'
import { PricingSection } from './PricingSection'
import { ScreenshotsSection } from './ScreenshotsSection'
import styles from './LandingPage.module.scss'

export function LandingPage() {
  const pathname = useLocation({ select: (l) => l.pathname })
  // The address is the language (the route sets i18n to it).
  const lang = landingLanguage(pathname) ?? 'en'
  const { t } = useTranslation()
  // No retries: a failing /me is a guest view at once, not after seconds of
  // a spinner on the main button.
  const {
    data: account,
    isPending,
    isFetched,
  } = useMeControllerMe({ query: { ...sessionCheckOptions(), retry: false } })
  // Show the CTAs only once /me resolves so a signed-in owner doesn't see
  // "Create a free account" flash before "Open the cabinet" appears. One state
  // for the whole page: the pricing buttons get the same.
  const resolved = isFetched || !isPending
  const signedIn = resolved && !!account

  const cta = !resolved ? (
    <Button variant="solid" colorScheme="blue" size="large" loading>
      {t('landing.cta')}
    </Button>
  ) : (
    <Button
      variant="solid"
      colorScheme="blue"
      size="large"
      nativeButton={false}
      role="link"
      render={<Link to={signedIn ? '/today' : '/sign-up'} />}
    >
      {t(signedIn ? 'landing.ctaSigned' : 'landing.cta')}
    </Button>
  )

  return (
    <div className={styles.page}>
      <main>
        <div className={styles.hero}>
          <Typography variant="h1" component="h1">
            {t('landing.heroTitle')}
          </Typography>
          <Typography variant="t1" color="grey-500" className={styles.heroText}>
            {t('landing.heroText')}
          </Typography>
          {cta}
          {resolved && !signedIn && (
            <div className={styles.signInRow}>
              <Typography variant="t3" color="grey-400">
                {t('landing.haveAccount')}
              </Typography>
              <Button
                variant="ghost"
                colorScheme="blue"
                size="small"
                nativeButton={false}
                role="link"
                render={<Link to="/sign-in" />}
              >
                {t('auth.signIn.submit')}
              </Button>
            </div>
          )}
          <Typography
            variant="t3"
            color="grey-400"
            className={styles.trialNote}
          >
            {t('landing.trialNote')}
          </Typography>
        </div>

        <section className={styles.features}>
          <Typography
            variant="h2"
            component="h2"
            className={styles.featuresTitle}
          >
            {t('landing.features.title')}
          </Typography>
          <div className={styles.grid}>
            <div className={styles.featureCard}>
              <RiCalendarLine aria-hidden size={24} />
              <Typography variant="h5" component="h3">
                {t('landing.features.booking.title')}
              </Typography>
              <Typography variant="t2" color="grey-500">
                {t('landing.features.booking.text')}
              </Typography>
            </div>
            <div className={styles.featureCard}>
              <RiGroupLine aria-hidden size={24} />
              <Typography variant="h5" component="h3">
                {t('landing.features.schedule.title')}
              </Typography>
              <Typography variant="t2" color="grey-500">
                {t('landing.features.schedule.text')}
              </Typography>
            </div>
            <div className={styles.featureCard}>
              <RiNotification3Line aria-hidden size={24} />
              <Typography variant="h5" component="h3">
                {t('landing.features.notifications.title')}
              </Typography>
              <Typography variant="t2" color="grey-500">
                {t('landing.features.notifications.text')}
              </Typography>
            </div>
            <div className={styles.featureCard}>
              <RiTeamLine aria-hidden size={24} />
              <Typography variant="h5" component="h3">
                {t('landing.features.team.title')}
              </Typography>
              <Typography variant="t2" color="grey-500">
                {t('landing.features.team.text')}
              </Typography>
            </div>
            <div className={styles.featureCard}>
              <RiUserLine aria-hidden size={24} />
              <Typography variant="h5" component="h3">
                {t('landing.features.clients.title')}
              </Typography>
              <Typography variant="t2" color="grey-500">
                {t('landing.features.clients.text')}
              </Typography>
            </div>
            <div className={styles.featureCard}>
              <RiSmartphoneLine aria-hidden size={24} />
              <Typography variant="h5" component="h3">
                {t('landing.features.pwa.title')}
              </Typography>
              <Typography variant="t2" color="grey-500">
                {t('landing.features.pwa.text')}
              </Typography>
            </div>
          </div>
        </section>

        <ScreenshotsSection lang={lang} />

        <PricingSection signedIn={resolved ? signedIn : undefined} />

        <div className={styles.closingCta}>{cta}</div>
      </main>

      <LegalFooter />
    </div>
  )
}
