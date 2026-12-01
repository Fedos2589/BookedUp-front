// A time zone the way a client reads it: «Москва, стандартное время (UTC+3)»,
// not the IANA name. `at` picks winter/summer time.
export function zoneLabel(timeZone: string, language: string, at: Date) {
  const part = (timeZoneName: 'longGeneric' | 'shortOffset') =>
    new Intl.DateTimeFormat(language, { timeZone, timeZoneName })
      .formatToParts(at)
      .find((p) => p.type === 'timeZoneName')?.value ?? timeZone
  return {
    zone: part('longGeneric'),
    offset: part('shortOffset')
      .replace('GMT', 'UTC')
      .replace(/[+−-]0$/, ''),
  }
}
