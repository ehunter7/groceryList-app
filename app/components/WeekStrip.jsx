import React from 'react'
import { Pressable, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'

import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { useMealPlan } from '../mealPlan/MealPlanContext'
import { shortWeekday, startOfWeek, toDayKey, todayKey, weekDays } from '../utility/dates'
import RecipeImage from './RecipeImage'

// "This week" preview on the recipes page: one column per day with the first planned
// recipe's photo. Tapping anywhere opens the full plan.
function WeekStrip({ onPress }) {
  const { entries } = useMealPlan()
  const days = weekDays(startOfWeek())
  const today = todayKey()
  const planned = entries.filter((entry) => entry.date >= toDayKey(days[0]) && entry.date <= toDayKey(days[6]))

  return (
    <Pressable onPress={onPress} className="gap-3 rounded-xl border border-border bg-card p-3 active:opacity-80">
      <View className="flex-row items-center justify-between">
        <Text className="font-semibold">This week</Text>
        <View className="flex-row items-center gap-1">
          <Text className="text-sm text-muted-foreground">
            {planned.length ? `${planned.length} planned` : 'Plan your week'}
          </Text>
          <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
        </View>
      </View>
      <View className="flex-row gap-1.5">
        {days.map((day) => {
          const key = toDayKey(day)
          const dayEntries = planned.filter((entry) => entry.date === key)
          const isToday = key === today
          return (
            <View key={key} className="flex-1 items-center gap-1">
              <Text className={cn('text-[11px] text-muted-foreground', isToday && 'font-semibold text-foreground')}>
                {shortWeekday(day)}
              </Text>
              <View
                className={cn(
                  'aspect-square w-full overflow-hidden rounded-md border border-border',
                  isToday && 'border-foreground',
                )}
              >
                {dayEntries.length ? (
                  <RecipeImage uri={dayEntries[0].recipeImage} className="h-full w-full" iconSize={14} />
                ) : (
                  <View className="h-full w-full items-center justify-center bg-muted/40">
                    <Text className="text-xs text-muted-foreground">{day.getDate()}</Text>
                  </View>
                )}
              </View>
              {dayEntries.length > 1 ? (
                <Text className="text-[10px] text-muted-foreground">+{dayEntries.length - 1}</Text>
              ) : null}
            </View>
          )
        })}
      </View>
    </Pressable>
  )
}

export default WeekStrip
