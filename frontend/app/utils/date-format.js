import { format as f, formatDistanceToNow as fD } from 'date-fns'
import { nl, enGB as en } from 'date-fns/locale'
const locales = { en, nl }

function langFromLocale(locale) {
  if (locale.length > 2 && locale.split('-').length > 1) {
    return locale.split('-')[0]
  }
  return locale
}


// by providing a default string of 'PP' or any of its variants for `formatStr`
// it will format dates in whichever way is appropriate to the locale
function format (date, formatStr = 'PP', currentLocale = 'nl') {
  const locale = langFromLocale(currentLocale)
  
  if (!(date instanceof Date)) {
    date = new Date(date)
  }
  return f(date, formatStr, {
    locale: locales[locale] // or global.__localeId__
  })
}

function formatDistanceToNow (date, currentLocale = 'nl', addSuffix = false) {
  return fD(date, { locale: locales[currentLocale], addSuffix })
}

// Date/time for the backend: local time without timezone, e.g. "2026-12-06T09:00:00".
// The database columns are TIMESTAMP WITHOUT TIME ZONE and the site reads them as Dutch local time.
// A value with timezone ("...Z", what JSON makes of a Date) makes the server crash
// (500: can't subtract offset-naive and offset-aware datetimes). Empty -> null.
const pad = (n) => String(n).padStart(2, '0')
function toLocalDateTime (value) {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  if (isNaN(d)) return null
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export { format, formatDistanceToNow, langFromLocale, toLocalDateTime }
