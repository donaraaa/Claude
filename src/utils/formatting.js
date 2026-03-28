export const fmt = (amount, symbol = '£') => {
  const abs = Math.abs(amount)
  if (abs >= 1_000_000) return `${amount < 0 ? '-' : ''}${symbol}${(abs / 1_000_000).toFixed(2)}m`
  if (abs >= 10_000) return `${amount < 0 ? '-' : ''}${symbol}${Math.round(abs).toLocaleString()}`
  return `${amount < 0 ? '-' : ''}${symbol}${abs.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
}

export const fmtFull = (amount, symbol = '£') => {
  const abs = Math.abs(amount)
  return `${amount < 0 ? '-' : ''}${symbol}${abs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export const fmtDate = (d) => {
  if (!d) return ''
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export const fmtMonthYear = (d) => {
  if (!d) return ''
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

export const today = () => new Date().toISOString().split('T')[0]

export const monthKey = (dateStr) => dateStr?.substring(0, 7) ?? ''

export const prevMonth = (monthStr) => {
  const [y, m] = monthStr.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const nextMonth = (monthStr) => {
  const [y, m] = monthStr.split('-').map(Number)
  const d = new Date(y, m, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const currentMonth = () => today().substring(0, 7)

export const yearsBetween = (dateA, dateB) => {
  const a = new Date(dateA)
  const b = new Date(dateB)
  return (b - a) / (1000 * 60 * 60 * 24 * 365.25)
}

export const addMonths = (dateStr, months) => {
  const d = new Date(dateStr + 'T00:00:00')
  d.setMonth(d.getMonth() + months)
  return d.toISOString().split('T')[0]
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36)
