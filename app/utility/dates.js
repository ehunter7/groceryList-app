// Local calendar-day helpers for the meal plan. Days are stored as "YYYY-MM-DD".

const pad = (n) => String(n).padStart(2, '0')

export const toDayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const fromDayKey = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (date, days) => {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

// Monday of the week containing `date`.
export const startOfWeek = (date = new Date()) => {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (day.getDay() + 6) % 7 // Monday = 0
  return addDays(day, -offset)
}

export const weekDays = (weekStart) => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

export const todayKey = () => toDayKey(new Date())

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const shortWeekday = (date) => WEEKDAYS[date.getDay()]
export const longWeekday = (date) =>
  ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date.getDay()]
export const shortDate = (date) => `${MONTHS[date.getMonth()]} ${date.getDate()}`

// "This week", "Next week", "Last week" or "Mar 3 – Mar 9".
export const weekLabel = (weekStart) => {
  const diff = Math.round((weekStart - startOfWeek()) / (7 * 24 * 60 * 60 * 1000))
  if (diff === 0) return 'This week'
  if (diff === 1) return 'Next week'
  if (diff === -1) return 'Last week'
  return `${shortDate(weekStart)} – ${shortDate(addDays(weekStart, 6))}`
}
