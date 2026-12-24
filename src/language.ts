export const LANGUAGES = ['en', 'ru'] as const
export type Language = (typeof LANGUAGES)[number]

// The landing page is the one place where the address says the language: / is
// English, /ru is Russian. Anywhere else null.
export function landingLanguage(pathname: string): Language | null {
  // The router opens /ru/ and /RU as the same page, so the address is read the same way.
  const path = pathname.toLowerCase().replace(/\/+$/, '')
  if (path === '') return 'en'
  if (path === '/ru') return 'ru'
  return null
}

// The landing's address for a language: the inverse of `landingLanguage`.
export const landingPath = (language: Language) =>
  language === 'ru' ? '/ru' : '/'

// The first of the browser's preferred languages the app speaks; English when
// none is (also the default). Only the primary subtag counts: ru-RU → ru.
export function detectLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const primary = tag.split('-')[0].toLowerCase()
    const known = LANGUAGES.find((language) => language === primary)
    if (known) return known
  }
  return 'en'
}

// The cookie the back sets when the language is chosen (PUT /locale) and at
// sign-in: not HttpOnly, so the page knows its language before any request.
const COOKIE_NAME = 'lang'

export const isLanguage = (value: string | null): value is Language =>
  LANGUAGES.some((language) => language === value)

// The app's language as a `Language` (i18n may say a tag the app doesn't know).
export const currentLanguage = (language: string): Language =>
  isLanguage(language) ? language : 'en'

function cookieLanguage(): Language | null {
  const prefix = `${COOKIE_NAME}=`
  const entry = document.cookie
    .split('; ')
    .find((item) => item.startsWith(prefix))
  const value = entry?.slice(prefix.length) ?? null
  return isLanguage(value) ? value : null
}

// What the app starts in: the back's cookie, else the browser's preference.
export function initialLanguage(preferred: readonly string[]): Language {
  return cookieLanguage() ?? detectLanguage(preferred)
}

// Each language under its own name, whatever the app speaks now: someone who
// landed in the wrong one must still recognise theirs.
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  ru: 'Русский',
}
