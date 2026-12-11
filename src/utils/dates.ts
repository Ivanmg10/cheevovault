import { LANGUAGES } from '@/utils/languages'

/**
 * The moment of a date the platforms send, in ms (NaN when unreadable).
 *
 * RA, and every unlock feed built on the same shape, send "2026-10-17 18:30:00"
 * with no zone, and it is UTC. `new Date('2026-10-17T18:30:00')` reads that as
 * local time, off by the viewer's offset (a day near midnight), so every parse of
 * such a string goes through here. A string that already carries a zone ("Z" or
 * an offset) is read as it says.
 */
export function parseUnlockTime(s: string | null | undefined): number {
  if (!s) return NaN
  const iso = s.replace(' ', 'T')
  // A date alone ("2026-10-17") is already UTC for Date.parse.
  return Date.parse(iso.length <= 10 || /(Z|[+-]\d\d:?\d\d)$/i.test(iso) ? iso : `${iso}Z`)
}

/** The same moment as an ISO string ("…T18:30:00.000Z"), or null when there is none to read. */
export function unlockIso(s: string | null | undefined): string | null {
  const t = parseUnlockTime(s)
  return Number.isNaN(t) ? null : new Date(t).toISOString()
}

/**
 * "2026-10-17" of a moment, in UTC: the day key of what compares people with each other (Vault Points'
 * periods, the rankings' streaks), so everyone is measured on the same clock. Never a person's own days.
 */
export function utcDay(d: Date | number): string {
  return new Date(d).toISOString().slice(0, 10)
}

/** "2026-10-17" of a moment, in the reader's local time (the calendar they look at). */
export function localDay(d: Date | number): string {
  const day = new Date(d)
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}

const DAY_FORMATS = new Map<string, Intl.DateTimeFormat>()

/**
 * "2026-10-17" of a moment on a person's own calendar: `timeZone` (an IANA name, checked with
 * `isTimeZone`) on the server, which does not live in theirs; the browser's own zone without it.
 * An unlock at 00:50 in Madrid is that day, not the UTC day before (the owner's report, 2026-11-19).
 */
export function dayIn(d: Date | number, timeZone?: string): string {
  if (!timeZone) return localDay(d)
  let format = DAY_FORMATS.get(timeZone)
  if (!format) {
    format = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    DAY_FORMATS.set(timeZone, format)
  }
  const part = Object.fromEntries(format.formatToParts(new Date(d)).map((p) => [p.type, p.value]))
  return `${part.year}-${part.month}-${part.day}`
}

const HOUR_FORMATS = new Map<string, Intl.DateTimeFormat>()

/** The hour (0 to 23) of a moment on a person's own clock: `timeZone` on the server and in tests, the browser's own without it. */
export function hourIn(d: Date | number, timeZone?: string): number {
  const key = timeZone ?? ''
  let format = HOUR_FORMATS.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', ...(timeZone ? { timeZone } : {}) })
    HOUR_FORMATS.set(key, format)
  }
  return Number(format.format(new Date(d)))
}

/** An hour of the day (0 to 24) as a clock time in the reader's language ("21:00", "9:00 PM"); 24 is midnight. */
export function formatHour(hour: number, lang: string): string {
  return new Date(2000, 0, 1, hour % 24).toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' })
}

/** The day of a platform date (its zone-less UTC string, or one with a zone) on a person's calendar; '' when unreadable. */
export function unlockDay(s: string | null | undefined, timeZone?: string): string {
  const t = parseUnlockTime(s)
  return Number.isNaN(t) ? '' : dayIn(t, timeZone)
}

/** Whether `zone` is an IANA time zone name ("Europe/Madrid", "UTC") this runtime knows: what a client may send. */
export function isTimeZone(zone: unknown): zone is string {
  if (typeof zone !== 'string' || zone.length > 64 || !/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/.test(zone)) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/**
 * The site's one date format (#130, the owner on the canvas, 2026-11-07): day and short month in the
 * reader's language, the year only when it is not the current one ("23 oct", "Oct 23", "3 oct 2025").
 * Never a numeric one ("3/10/2026") and never written by hand: `uiGuard` refuses both. On screen,
 * `ui/DateText`; where JSX cannot go, `formatDate` / `formatDay` with no options.
 */
export function dateFormat(d: Date, now = new Date()): Intl.DateTimeFormatOptions {
  return d.getFullYear() === now.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }
}

/**
 * A platform date (its string, or a moment in ms) for a reader, in their language, in the one format;
 * "—" when there is none. `options` is for a date that is not "the date of something" (an axis, a month).
 */
export function formatDate(s: string | number | null | undefined, lang: string, options?: Intl.DateTimeFormatOptions): string {
  const t = typeof s === 'number' ? s : parseUnlockTime(s)
  if (Number.isNaN(t)) return '—'
  const d = new Date(t)
  return d.toLocaleDateString(lang, options ?? dateFormat(d))
}

/** A platform date with its time, where the time is the point (an unlock's moment): the one format, then hh:mm. */
export function formatDateTime(s: string | number | null | undefined, lang: string): string {
  const t = typeof s === 'number' ? s : parseUnlockTime(s)
  if (Number.isNaN(t)) return '—'
  const d = new Date(t)
  return d.toLocaleString(lang, { ...dateFormat(d), hour: '2-digit', minute: '2-digit' })
}

/**
 * How long ago, in the given language ("2 hours ago", "hace 2 horas"), in the
 * largest unit that fits ("6 mo. ago", or with `style: 'long'` "6 months ago": where
 * "6 m" could be minutes). "—" when there is no date to tell.
 */
export function relativeTime(dateStr: string | null | undefined, lang = 'en', style: 'short' | 'long' = 'short'): string {
  if (!dateStr) return '—'
  const t = parseUnlockTime(dateStr)
  if (isNaN(t)) return '—'
  const secs = Math.round((t - Date.now()) / 1000)
  const fmt = new Intl.RelativeTimeFormat(lang, { numeric: 'auto', style })
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of units) {
    if (Math.abs(secs) >= size) return fmt.format(Math.trunc(secs / size), unit)
  }
  return fmt.format(0, 'minute')
}

export type SpanLabels = { underMinute: string; minutes: string; hours: string; days: string; months: string }

/**
 * How long it took from the first unlock to the last, in the largest unit
 * that fits ("{n}" in each label is the count). Null with fewer than two
 * dated unlocks: there is no span to tell.
 */
export function unlockSpan(dates: (string | null | undefined)[], labels: SpanLabels): string | null {
  const times = dates.filter((d): d is string => !!d).map((d) => new Date(d).getTime()).filter((t) => !Number.isNaN(t))
  if (times.length < 2) return null
  const mins = Math.floor((Math.max(...times) - Math.min(...times)) / 60000)
  const hours = Math.floor(mins / 60)
  const days = Math.floor(hours / 24)
  if (mins < 1) return labels.underMinute
  if (hours < 1) return labels.minutes.replace('{n}', String(mins))
  if (days < 1) return labels.hours.replace('{n}', String(hours))
  if (days < 30) return labels.days.replace('{n}', String(days))
  return labels.months.replace('{n}', String(Math.floor(days / 30)))
}

/**
 * A calendar day ("2026-06-05") in the app's language, read as a local date:
 * parsed as UTC it can land on the day before west of Greenwich. Without
 * `options`, the one format (`dateFormat`).
 */
export function formatDay(day: string, lang: string, options?: Intl.DateTimeFormatOptions): string {
  const d = new Date(`${day}T00:00:00`)
  return d.toLocaleDateString(lang, options ?? dateFormat(d))
}

/**
 * A month of a calendar day or month key ("2026-03-14", "2026-03") in the reader's language: `long` is the month with its
 * year as a heading ("Marzo de 2026", "March 2026"; only its first letter in capitals), `short` and `narrow` the month
 * alone for a calendar head ("mar", "M"); `name` is the month alone in full ("marzo"). Never a month written by hand: the guard refuses it.
 */
export function formatMonth(day: string, lang: string, width: 'long' | 'name' | 'short' | 'narrow' = 'long'): string {
  const d = new Date(`${day.slice(0, 7)}-01T00:00:00`)
  if (width === 'name') return d.toLocaleDateString(lang, { month: 'long' })
  if (width !== 'long') return d.toLocaleDateString(lang, { month: width })
  return upperFirst(d.toLocaleDateString(lang, { month: 'long', year: 'numeric' }), lang)
}

const fold = (w: string) => w.normalize('NFD').replace(/[\p{M}.]/gu, '').toLowerCase()

let monthNames: Map<string, number> | null = null

/** Every month's short and long name in the app's languages, folded ("janv", "styczen", "января"), to its number; a name two months share is dropped. */
function storeMonths(): Map<string, number> {
  if (monthNames) return monthNames
  const found = new Map<string, number | null>()
  for (const { id } of LANGUAGES) {
    for (const month of ['short', 'long'] as const) {
      const alone = new Intl.DateTimeFormat(id, { month, timeZone: 'UTC' })
      const inDate = new Intl.DateTimeFormat(id, { day: 'numeric', month, timeZone: 'UTC' })
      for (let m = 1; m <= 12; m++) {
        const d = new Date(Date.UTC(2000, m - 1, 15))
        const names = [alone.format(d), inDate.formatToParts(d).find((p) => p.type === 'month')?.value ?? '']
        for (const name of names.map(fold).filter(Boolean)) found.set(name, found.has(name) && found.get(name) !== m ? null : m)
      }
    }
  }
  monthNames = new Map([...found].filter((e): e is [string, number] => e[1] !== null))
  return monthNames
}

/**
 * A store's release date as a calendar day ("2014-01-15"), or null when it names no
 * day ("Coming soon", "Q3 2026"). Steam writes it in the reader's language:
 * "15 ENE 2014", "Jan 15, 2014", "15. Jan. 2014", "15 janv. 2014", "2014年1月15日".
 */
export function parseStoreDay(s: string | null | undefined): string | null {
  if (!s) return null
  const pad = (n: number) => String(n).padStart(2, '0')
  const check = (y: number, m: number, d: number) => {
    const day = `${y}-${pad(m)}-${pad(d)}`
    const t = new Date(`${day}T00:00:00Z`)
    return !Number.isNaN(t.getTime()) && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? day : null
  }
  const yearFirst = s.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/)
  if (yearFirst) return check(+yearFirst[1], +yearFirst[2], +yearFirst[3])
  const year = s.match(/(?<!\d)(\d{4})(?!\d)/)
  const day = s.replace(/(?<!\d)\d{4}(?!\d)/, '').match(/(?<!\d)(\d{1,2})(?!\d)/)
  const word = s.match(/\p{L}[\p{L}.]*/u)
  const month = word && storeMonths().get(fold(word[0]))
  return year && day && month ? check(+year[1], month, +day[1]) : null
}

/** The calendar day `n` days after `day` (before, when negative), as "YYYY-MM-DD", local time. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00`)
  d.setDate(d.getDate() + n)
  return localDay(d)
}

/** Every day from `start` to `end` (inclusive), as "YYYY-MM-DD", local time. */
export function daysBetween(start: string, end: string): string[] {
  const out: string[] = []
  const d = new Date(`${start}T00:00:00`)
  const last = new Date(`${end}T00:00:00`)
  while (d <= last) {
    out.push(localDay(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}

/** The seven day keys ("YYYY-MM-DD") of the week that starts on `monday`: the weeks the best-week card counts. */
export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

/** The Monday ("YYYY-MM-DD") of the week a day key falls in. */
export function mondayOf(day: string): string {
  return addDays(day, -((new Date(`${day}T00:00:00`).getDay() + 6) % 7))
}

/** `text` with only its first letter in capitals ("noviembre de 2026" → "Noviembre de 2026"): a name that starts a line, never the CSS `capitalize` that does it to every word. */
export function upperFirst(text: string, lang: string): string {
  return `${text.charAt(0).toLocaleUpperCase(lang)}${text.slice(1)}`
}

/** A day with its weekday ("Friday, Nov 13", "Viernes, 13 nov"): the weekday in the reader's language with only its first letter capital, then the one format. */
export function formatWeekdayDay(day: string, lang: string): string {
  const weekday = formatDay(day, lang, { weekday: 'long' })
  return `${upperFirst(weekday, lang)}, ${formatDay(day, lang)}`
}

/** A store's release date in the one format when it names a day; otherwise as it comes, in sentence case ("COMING SOON" → "Coming soon"). */
export function formatStoreDate(s: string | null | undefined, lang: string): string | null {
  if (!s) return null
  const day = parseStoreDay(s)
  return day ? formatDay(day, lang) : upperFirst(s.toLocaleLowerCase(lang), lang)
}

/** The newest of some unlock dates, as it came ("2026-10-17 18:30:00" or ISO); null when none can be read. */
export function latestUnlock(dates: (string | null | undefined)[]): string | null {
  let best: string | null = null
  let bestT = -Infinity
  for (const d of dates) {
    const t = parseUnlockTime(d)
    if (t > bestT) [best, bestT] = [d ?? null, t]
  }
  return best
}
