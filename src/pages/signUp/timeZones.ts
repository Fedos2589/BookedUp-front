// The IANA zones a browser knows, for picking the business's time zone.
export function supportedTimeZones(): string[] {
  return Intl.supportedValuesOf('timeZone')
}

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

// Intl's list holds canonical names only, so a browser set to `UTC` would not
// find its own zone there; the back accepts both.
export function timeZoneOptions(
  zones: readonly string[],
  browserZone: string,
): string[] {
  return [...new Set([...zones, browserZone])].sort()
}

// «America/Argentina/Buenos_Aires» → «Buenos Aires»: what tells apart the
// zones that share one name («Moscow Standard Time» is Moscow, Kirov…).
export function zoneCity(zone: string): string {
  return (zone.split('/').pop() ?? zone).replaceAll('_', ' ')
}

// What a zone is shown as and searched by: its name, and its city when that
// tells it apart («Moscow Standard Time (UTC+3) · Kirov»).
export function zoneText(zone: string, name: string): string {
  const city = zoneCity(zone)
  return city === name ? name : `${name} · ${city}`
}

// A zone matches by the text it is shown as or by its id («Europe/Moscow»).
export function zoneMatches(
  zone: string,
  query: string,
  text: string,
): boolean {
  const wanted = query.trim().toLowerCase()
  return (
    text.toLowerCase().includes(wanted) || zone.toLowerCase().includes(wanted)
  )
}
