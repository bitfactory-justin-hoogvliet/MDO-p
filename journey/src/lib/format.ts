const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']

/** "2021-03" → month precision, "2021-03-14" → day precision. */
export function isMonthPrecision(iso: string): boolean {
  return /^\d{4}-\d{2}$/.test(iso)
}

/** "2021-03" → "2021-03-01" so dates can be compared as strings. */
export function normalizeDate(iso: string): string {
  return isMonthPrecision(iso) ? `${iso}-01` : iso
}

/** Milliseconds since epoch (UTC), for positioning on axes and charts. */
export function toTime(iso: string): number {
  const [y, m, d] = normalizeDate(iso).split('-').map(Number)
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)
}

/** "9 okt 2026", or "okt 2026" for a month-precision date. */
export function formatDate(iso: string): string {
  const [y, m, d] = normalizeDate(iso).split('-').map(Number)
  const month = MONTHS[(m ?? 1) - 1]
  return isMonthPrecision(iso) ? `${month} ${y}` : `${d} ${month} ${y}`
}

/** "mei 2023 – okt 2023" */
export function formatPeriod(from: string, to: string): string {
  return `${formatDate(from.slice(0, 7))} – ${formatDate(to.slice(0, 7))}`
}

/** Full years between birth date and a given date. */
export function age(birthDate: string, on: string): number {
  const [by, bm, bd] = normalizeDate(birthDate).split('-').map(Number)
  const [oy, om, od] = normalizeDate(on).split('-').map(Number)
  let years = (oy ?? 0) - (by ?? 0)
  if ((om ?? 0) < (bm ?? 0) || (om === bm && (od ?? 0) < (bd ?? 0))) years--
  return years
}

/** "3 jaar en 4 maanden" */
export function formatDuration(from: string, to: string): string {
  const [fy, fm] = normalizeDate(from).split('-').map(Number)
  const [ty, tm] = normalizeDate(to).split('-').map(Number)
  const months = ((ty ?? 0) - (fy ?? 0)) * 12 + ((tm ?? 0) - (fm ?? 0)) + 1
  const years = Math.floor(months / 12)
  const rest = months % 12
  const parts: string[] = []
  if (years > 0) parts.push(`${years} jaar`)
  if (rest > 0) parts.push(`${rest} ${rest === 1 ? 'maand' : 'maanden'}`)
  return parts.length ? parts.join(' en ') : 'minder dan een maand'
}

/** 64.5 → "64,5" */
export function formatNumber(value: number): string {
  return value.toLocaleString('nl-NL', { maximumFractionDigits: 1 })
}

/** 5 → "over 5 dagen", 1 → "morgen", 0 → "vandaag", -2 → "2 dagen verlopen". */
export function formatDaysLeft(days: number): string {
  if (days < 0) return `${-days} ${days === -1 ? 'dag' : 'dagen'} verlopen`
  if (days === 0) return 'vandaag'
  if (days === 1) return 'morgen'
  return `over ${days} dagen`
}

/** -3 → "−3", 2.5 → "+2,5", 0 → "0" */
export function formatDelta(value: number): string {
  if (value === 0) return '0'
  return `${value > 0 ? '+' : '−'}${formatNumber(Math.abs(value))}`
}
