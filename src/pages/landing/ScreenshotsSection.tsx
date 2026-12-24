import { useTranslation } from 'react-i18next'

import scheduleEn from '@/pages/landing/assets/en/01-schedule.webp'
import bookingEn from '@/pages/landing/assets/en/02-booking.webp'
import scheduleRu from '@/pages/landing/assets/ru/01-schedule.webp'
import bookingRu from '@/pages/landing/assets/ru/02-booking.webp'
import styles from './ScreenshotsSection.module.scss'

const SHOTS = {
  en: [
    { src: scheduleEn, altKey: 'landing.screenshots.schedule' as const },
    { src: bookingEn, altKey: 'landing.screenshots.booking' as const },
  ],
  ru: [
    { src: scheduleRu, altKey: 'landing.screenshots.schedule' as const },
    { src: bookingRu, altKey: 'landing.screenshots.booking' as const },
  ],
}

export function ScreenshotsSection({ lang }: { lang: 'en' | 'ru' }) {
  const { t } = useTranslation(undefined, { lng: lang })
  const shots = SHOTS[lang]

  return (
    <section
      className={styles.section}
      aria-label={t('landing.features.title')}
    >
      <ul className={styles.grid}>
        {shots.map(({ src, altKey }) => (
          <li key={src} className={styles.item}>
            <img
              src={src}
              alt={t(altKey)}
              loading="lazy"
              className={styles.image}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
