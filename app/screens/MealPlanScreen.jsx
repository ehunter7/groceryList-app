import React, { useLayoutEffect, useMemo, useState } from 'react'
import { Alert, Pressable, ScrollView, View } from 'react-native'
import { ChevronLeft, ChevronRight, MoreHorizontal, Plus, ShoppingCart } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import mealPlan from '../api/mealPlan'
import { useRecipes } from '../recipes/RecipesContext'
import { useSpace } from '../spaces/SpaceContext'
import IconButton from '../components/IconButton'
import RecipeImage from '../components/RecipeImage'
import Screen from '../components/Screen'
import ThemeToggle from '../components/ThemeToggle'
import { useMealPlan } from '../mealPlan/MealPlanContext'
import route from '../navigation/route'
import { addDays, longWeekday, shortDate, startOfWeek, toDayKey, todayKey, weekDays, weekLabel } from '../utility/dates'
import { showMenu } from '../utility/menu'

// Week-at-a-glance plan: add recipes to each day, open them, or send the week's
// ingredients to the grocery list.
function MealPlanScreen({ navigation }) {
  const { recipes } = useRecipes()
  const { spaceId } = useSpace()
  const { entries } = useMealPlan()
  const [weekStart, setWeekStart] = useState(startOfWeek())
  const days = weekDays(weekStart)
  const today = todayKey()

  useLayoutEffect(() => {
    navigation.setOptions({ headerRight: () => <ThemeToggle /> })
  }, [navigation])

  const weekEntries = useMemo(() => {
    const from = toDayKey(days[0])
    const to = toDayKey(days[6])
    return entries.filter((entry) => entry.date >= from && entry.date <= to)
  }, [entries, weekStart])

  const recipesById = useMemo(() => new Map(recipes.map((entry) => [entry.id, entry])), [recipes])
  // Recipes that still exist (a planned recipe may have been removed since).
  const weekRecipeIds = [...new Set(weekEntries.map((entry) => entry.recipeId))].filter((id) => recipesById.has(id))

  const openEntry = (planEntry) => {
    const recipe = recipesById.get(planEntry.recipeId)
    if (recipe) navigation.navigate(route.RECIPE_DETAILS, recipe)
    else Alert.alert('Recipe not found', 'This recipe may have been removed.')
  }

  const handleEntryMenu = (planEntry) =>
    showMenu({
      title: planEntry.recipeTitle,
      message: planEntry.addedBy?.name ? `Planned by ${planEntry.addedBy.name}` : undefined,
      options: ['Open recipe', 'Add ingredients to list', 'Remove from plan'],
      destructiveIndex: 2,
      onSelect: (index) => {
        if (index === 0) return openEntry(planEntry)
        if (index === 1) {
          if (!recipesById.has(planEntry.recipeId)) return openEntry(planEntry)
          return navigation.navigate(route.ADD_TO_LIST, { recipeIds: [planEntry.recipeId] })
        }
        mealPlan
          .removeFromPlan(spaceId, planEntry.id)
          .catch(() => Alert.alert('Could not update the plan', 'Check your connection and try again.'))
      },
    })

  return (
    <Screen edges={[]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 p-4 pb-10"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center justify-between">
          <IconButton onPress={() => setWeekStart(addDays(weekStart, -7))} accessibilityLabel="Previous week">
            <Icon as={ChevronLeft} size={18} />
          </IconButton>
          <Pressable onPress={() => setWeekStart(startOfWeek())} className="items-center">
            <Text className="text-lg font-semibold">{weekLabel(weekStart)}</Text>
            <Text className="text-xs text-muted-foreground">
              {shortDate(days[0])} – {shortDate(days[6])}
            </Text>
          </Pressable>
          <IconButton onPress={() => setWeekStart(addDays(weekStart, 7))} accessibilityLabel="Next week">
            <Icon as={ChevronRight} size={18} />
          </IconButton>
        </View>

        <Button
          disabled={weekRecipeIds.length === 0}
          onPress={() => navigation.navigate(route.ADD_TO_LIST, { recipeIds: weekRecipeIds })}
        >
          <Icon as={ShoppingCart} size={16} />
          <Text>Shop for this week</Text>
        </Button>

        {days.map((day) => {
          const key = toDayKey(day)
          const dayEntries = weekEntries.filter((entry) => entry.date === key)
          const isToday = key === today
          const isPast = key < today
          return (
            <Card key={key} className={cn('gap-3 py-4', isPast && 'opacity-70')}>
              <View className="flex-row items-center justify-between px-4">
                <View className="flex-row items-baseline gap-2">
                  <Text className="font-semibold">{longWeekday(day)}</Text>
                  <Text className="text-sm text-muted-foreground">{shortDate(day)}</Text>
                  {isToday ? (
                    <View className="rounded-full bg-primary px-2 py-0.5">
                      <Text className="text-[10px] font-semibold text-primary-foreground">TODAY</Text>
                    </View>
                  ) : null}
                </View>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() => navigation.navigate(route.PICK_RECIPE, { day: key })}
                >
                  <Icon as={Plus} size={14} />
                  <Text>Add</Text>
                </Button>
              </View>

              {dayEntries.length === 0 ? (
                <Text className="px-4 text-sm text-muted-foreground">Nothing planned</Text>
              ) : (
                dayEntries.map((planEntry) => (
                  <Pressable
                    key={planEntry.id}
                    onPress={() => openEntry(planEntry)}
                    onLongPress={() => handleEntryMenu(planEntry)}
                    className="flex-row items-center gap-3 px-4 active:opacity-70"
                  >
                    <RecipeImage uri={planEntry.recipeImage} className="h-12 w-12 rounded-md" iconSize={18} />
                    <View className="flex-1">
                      <Text className="font-medium" numberOfLines={1}>
                        {planEntry.recipeTitle}
                      </Text>
                      {planEntry.addedBy?.name ? (
                        <Text className="text-xs text-muted-foreground">Planned by {planEntry.addedBy.name}</Text>
                      ) : null}
                    </View>
                    <Pressable
                      onPress={() => handleEntryMenu(planEntry)}
                      accessibilityLabel={`Options for ${planEntry.recipeTitle}`}
                      className="h-8 w-8 items-center justify-center rounded-md active:bg-accent"
                    >
                      <Icon as={MoreHorizontal} size={18} className="text-muted-foreground" />
                    </Pressable>
                  </Pressable>
                ))
              )}
            </Card>
          )
        })}
      </ScrollView>
    </Screen>
  )
}

export default MealPlanScreen
