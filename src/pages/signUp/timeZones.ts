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

// A zone matches by the name it is shown under or by its city.
export function zoneMatches(
  zone: string,
  query: string,
  label: string,
): boolean {
  const wanted = query.trim().toLowerCase()
  return (
    label.toLowerCase().includes(wanted) ||
    zoneCity(zone).toLowerCase().includes(wanted)
  )
}
