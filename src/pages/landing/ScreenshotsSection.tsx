import { useTranslation } from 'react-i18next'

import scheduleEn from '@/pages/landing/assets/en/01-schedule.webp'
import bookingEn from '@/pages/landing/assets/en/02-booking.webp'
import scheduleRu from '@/pages/landing/assets/ru/01-schedule.webp'
import bookingRu from '@/pages/landing/assets/ru/02-booking.webp'
import styles from './ScreenshotsSection.module.scss'

// The files' pixel sizes: the browser reserves the room before they load.
const SCHEDULE_SIZE = { width: 2880, height: 1800 }
const BOOKING_SIZE = { width: 1170, height: 2532 }

const SHOTS = {
  en: [
    {
      src: scheduleEn,
      altKey: 'landing.screenshots.schedule' as const,
      ...SCHEDULE_SIZE,
    },
    {
      src: bookingEn,
      altKey: 'landing.screenshots.booking' as const,
      ...BOOKING_SIZE,
    },
  ],
  ru: [
    {
      src: scheduleRu,
      altKey: 'landing.screenshots.schedule' as const,
      ...SCHEDULE_SIZE,
    },
    {
      src: bookingRu,
      altKey: 'landing.screenshots.booking' as const,
      ...BOOKING_SIZE,
    },
  ],
}

export function ScreenshotsSection({ lang }: { lang: 'en' | 'ru' }) {
  const { t } = useTranslation()
  const shots = SHOTS[lang]

  return (
    <section
      className={styles.section}
      aria-label={t('landing.screenshots.title')}
    >
      <ul className={styles.grid}>
        {shots.map(({ src, altKey, width, height }) => (
          <li key={src} className={styles.item}>
            <img
              src={src}
              alt={t(altKey)}
              width={width}
              height={height}
              loading="lazy"
              className={styles.image}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
