import React, { createContext, useContext, useEffect, useState } from 'react'

import groceries from '../api/groceries'
import AuthContext from '../auth/context'

const GroceryContext = createContext({ items: [], loading: true, error: null })

// Keeps one live subscription to the family's grocery list for the whole signed-in app,
// so the tab badge, the list screen and recipe screens all share the same items.
export function GroceryProvider({ children }) {
  const { user } = useContext(AuthContext)
  const [state, setState] = useState({ items: [], loading: true, error: null })

  useEffect(() => {
    if (!user?.family) return undefined
    setState({ items: [], loading: true, error: null })
    return groceries.subscribeToItems(
      user.family,
      (items) => setState({ items, loading: false, error: null }),
      (error) => setState((current) => ({ ...current, loading: false, error })),
    )
  }, [user?.family])

  return <GroceryContext.Provider value={state}>{children}</GroceryContext.Provider>
}

export const useGroceries = () => useContext(GroceryContext)
