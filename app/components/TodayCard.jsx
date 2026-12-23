import React from 'react'
import { Pressable, View } from 'react-native'
import { CalendarPlus, ChevronRight } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { useMealPlan } from '../mealPlan/MealPlanContext'
import { todayKey } from '../utility/dates'
import RecipeImage from './RecipeImage'

// "Today" card on the recipes page: today's planned meal as a big photo card that opens
// the recipe, with any other meals for today listed underneath. When nothing is planned
// it offers to plan one.
function TodayCard({ onOpenEntry, onPlanToday }) {
  const { entries } = useMealPlan()
  const today = todayKey()
  const meals = entries.filter((entry) => entry.date === today)

  if (meals.length === 0) {
    return (
      <View className="flex-row items-center gap-3 rounded-xl border border-dashed border-border p-4">
        <View className="flex-1">
          <Text className="font-semibold">Nothing planned today</Text>
          <Text className="text-sm text-muted-foreground">Pick a recipe for tonight.</Text>
        </View>
        <Button size="sm" variant="outline" onPress={onPlanToday}>
          <Icon as={CalendarPlus} size={14} />
          <Text>Plan</Text>
        </Button>
      </View>
    )
  }

  const [main, ...others] = meals

  return (
    <View className="overflow-hidden rounded-xl border border-border bg-card">
      <Pressable onPress={() => onOpenEntry(main)} className="active:opacity-80">
        <RecipeImage uri={main.recipeImage} className="h-40 w-full" />
        <View className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1">
          <Text className="text-xs font-semibold text-white">Today's meal</Text>
        </View>
        <View className="flex-row items-center gap-2 p-3">
          <View className="flex-1">
            <Text className="text-lg font-semibold" numberOfLines={1}>
              {main.recipeTitle}
            </Text>
            {main.addedBy?.name ? (
              <Text className="text-xs text-muted-foreground">Planned by {main.addedBy.name}</Text>
            ) : null}
          </View>
          <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
        </View>
      </Pressable>
      {others.map((entry) => (
        <Pressable
          key={entry.id}
          onPress={() => onOpenEntry(entry)}
          className="flex-row items-center gap-3 border-t border-border px-3 py-2 active:bg-accent"
        >
          <RecipeImage uri={entry.recipeImage} className="h-9 w-9 rounded-md" iconSize={14} />
          <Text className="flex-1 font-medium" numberOfLines={1}>
            {entry.recipeTitle}
          </Text>
          <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
        </Pressable>
      ))}
    </View>
  )
}

export default TodayCard
