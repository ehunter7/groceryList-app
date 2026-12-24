import React, { createContext, useContext, useEffect, useState } from 'react'

import API from '../api/api'
import { useSpace } from '../spaces/SpaceContext'

const RecipesContext = createContext({ recipes: [], loading: true, error: null })

// Live recipes of the current space, shared by every screen that lists or opens them.
export function RecipesProvider({ children }) {
  const { spaceId } = useSpace()
  const [state, setState] = useState({ recipes: [], loading: true, error: null })

  useEffect(() => {
    if (!spaceId) return undefined
    setState({ recipes: [], loading: true, error: null })
    return API.subscribeToRecipes(
      spaceId,
      (recipes) => setState({ recipes, loading: false, error: null }),
      (error) => setState((current) => ({ ...current, loading: false, error })),
    )
  }, [spaceId])

  return <RecipesContext.Provider value={state}>{children}</RecipesContext.Provider>
}

export const useRecipes = () => useContext(RecipesContext)
