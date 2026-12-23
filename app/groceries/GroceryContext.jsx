import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'

import groceries from '../api/groceries'
import AuthContext from '../auth/context'
import { normalizeName } from '../utility/groceryCategories'

const GroceryContext = createContext({ items: [], history: new Map(), loading: true, error: null })

// Keeps live subscriptions to the family's grocery list and item history for the whole
// signed-in app, so the tab badge, the list screen and recipe screens share them.
// `history` is a Map of normalized name -> { name, category, count, lastUsed }.
export function GroceryProvider({ children }) {
  const { user } = useContext(AuthContext)
  const [state, setState] = useState({ items: [], loading: true, error: null })
  const [historyList, setHistoryList] = useState(null)
  const seeded = useRef(new Set())

  useEffect(() => {
    if (!user?.family) return undefined
    setState({ items: [], loading: true, error: null })
    setHistoryList(null)
    seeded.current = new Set()
    const stopItems = groceries.subscribeToItems(
      user.family,
      (items) => setState({ items, loading: false, error: null }),
      (error) => setState((current) => ({ ...current, loading: false, error })),
    )
    const stopHistory = groceries.subscribeToHistory(user.family, setHistoryList, () => setHistoryList([]))
    return () => {
      stopItems()
      stopHistory()
    }
  }, [user?.family])

  const history = useMemo(
    () => new Map((historyList ?? []).map((entry) => [normalizeName(entry.name), entry])),
    [historyList],
  )

  // Items already on the list from before history existed get remembered once.
  useEffect(() => {
    if (!user?.family || historyList === null || state.loading) return
    const missing = state.items.filter((item) => {
      const key = normalizeName(item.name)
      return !history.has(key) && !seeded.current.has(key)
    })
    if (!missing.length) return
    missing.forEach((item) => seeded.current.add(normalizeName(item.name)))
    groceries.rememberItems(user.family, missing).catch(() => {})
  }, [state.items, history])

  return <GroceryContext.Provider value={{ ...state, history }}>{children}</GroceryContext.Provider>
}

export const useGroceries = () => useContext(GroceryContext)
