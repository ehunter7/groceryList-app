import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'

import mealPlan from '../api/mealPlan'
import AuthContext from '../auth/context'
import { todayKey } from '../utility/dates'

const MealPlanContext = createContext({ entries: [], loading: true, recentRecipeIds: [] })

// One live subscription to the family's meal plan, shared by the recipes screen,
// the plan screen and recipe details.
export function MealPlanProvider({ children }) {
  const { user } = useContext(AuthContext)
  const [state, setState] = useState({ entries: [], loading: true, error: null })

  useEffect(() => {
    if (!user?.family) return undefined
    setState({ entries: [], loading: true, error: null })
    return mealPlan.subscribeToPlan(
      user.family,
      (entries) => setState({ entries, loading: false, error: null }),
      (error) => setState((current) => ({ ...current, loading: false, error })),
    )
  }, [user?.family])

  // Recipes from past and current days, most recently planned first.
  const recentRecipeIds = useMemo(() => {
    const today = todayKey()
    const latest = new Map()
    state.entries.forEach((entry) => {
      if (entry.date > today) return
      const seen = latest.get(entry.recipeId)
      if (!seen || entry.date > seen) latest.set(entry.recipeId, entry.date)
    })
    return [...latest.entries()].sort((a, b) => (a[1] < b[1] ? 1 : -1)).map(([id]) => id)
  }, [state.entries])

  return (
    <MealPlanContext.Provider value={{ ...state, recentRecipeIds }}>{children}</MealPlanContext.Provider>
  )
}

export const useMealPlan = () => useContext(MealPlanContext)
