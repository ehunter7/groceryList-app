import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'

import groceries from '../api/groceries'
import savedListsApi from '../api/savedLists'
import { useSpace } from '../spaces/SpaceContext'
import { normalizeName } from '../utility/groceryCategories'

const GroceryContext = createContext({ items: [], history: new Map(), savedLists: null, loading: true, error: null })

// Keeps live subscriptions to the current space's grocery list and item history for the whole
// signed-in app, so the tab badge, the list screen and recipe screens share them.
// `history` is a Map of normalized name -> { name, category, count, lastUsed }.
// `savedLists` is null until loaded.
export function GroceryProvider({ children }) {
  const { spaceId } = useSpace()
  const [state, setState] = useState({ items: [], loading: true, error: null })
  const [historyList, setHistoryList] = useState(null)
  const [savedLists, setSavedLists] = useState(null)
  const seeded = useRef(new Set())

  useEffect(() => {
    if (!spaceId) return undefined
    setState({ items: [], loading: true, error: null })
    setHistoryList(null)
    setSavedLists(null)
    seeded.current = new Set()
    const stopItems = groceries.subscribeToItems(
      spaceId,
      (items) => setState({ items, loading: false, error: null }),
      (error) => setState((current) => ({ ...current, loading: false, error })),
    )
    const stopHistory = groceries.subscribeToHistory(spaceId, setHistoryList, () => setHistoryList([]))
    const stopSaved = savedListsApi.subscribeToSavedLists(spaceId, setSavedLists, () => setSavedLists([]))
    return () => {
      stopItems()
      stopHistory()
      stopSaved()
    }
  }, [spaceId])

  const history = useMemo(
    () => new Map((historyList ?? []).map((entry) => [normalizeName(entry.name), entry])),
    [historyList],
  )

  // Items already on the list from before history existed get remembered once.
  useEffect(() => {
    if (!spaceId || historyList === null || state.loading) return
    const missing = state.items.filter((item) => {
      const key = normalizeName(item.name)
      return !history.has(key) && !seeded.current.has(key)
    })
    if (!missing.length) return
    missing.forEach((item) => seeded.current.add(normalizeName(item.name)))
    groceries.rememberItems(spaceId, missing).catch(() => {})
  }, [state.items, history])

  return <GroceryContext.Provider value={{ ...state, history, savedLists }}>{children}</GroceryContext.Provider>
}

export const useGroceries = () => useContext(GroceryContext)
