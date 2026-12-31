import { normalizeName } from '../utility/groceryCategories'

// Every item ever added whose name contains the text: names starting with it first, then
// names with a word starting with it, then the rest; most-used first. Items already
// waiting on the list go last, marked `waiting`.
export const searchHistory = (history, waitingItems, text) => {
  const term = normalizeName(text)
  if (!term) return []
  const waitingNames = new Set(waitingItems.map((item) => normalizeName(item.name)))
  return [...history.values()]
    .map((entry) => {
      const key = normalizeName(entry.name)
      if (!key.includes(term)) return null
      const rank = key.startsWith(term) ? 0 : key.split(' ').some((word) => word.startsWith(term)) ? 1 : 2
      return { ...entry, rank, waiting: waitingNames.has(key) }
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        a.waiting - b.waiting ||
        a.rank - b.rank ||
        (b.count ?? 0) - (a.count ?? 0) ||
        (b.lastUsed ?? 0) - (a.lastUsed ?? 0),
    )
}
