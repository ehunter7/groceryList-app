import React, { useMemo, useState } from 'react'
import { Alert, FlatList, Pressable, View } from 'react-native'
import { Search } from 'lucide-react-native'

import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'
import mealPlan from '../api/mealPlan'
import { useRecipes } from '../recipes/RecipesContext'
import { useSpace } from '../spaces/SpaceContext'
import RecipeImage from '../components/RecipeImage'
import Screen from '../components/Screen'
import { useMealPlan } from '../mealPlan/MealPlanContext'
import { fromDayKey, longWeekday, shortDate } from '../utility/dates'

// Sheet for choosing a recipe to put on a day of the meal plan. Recently planned
// recipes come first.
function PickRecipeScreen({ navigation, route }) {
  const colors = useThemeColors()
  const { day } = route.params
  const { recipes } = useRecipes()
  const { spaceId, me: user } = useSpace()
  const { recentRecipeIds } = useMealPlan()
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const date = fromDayKey(day)

  const sorted = useMemo(() => {
    const rank = new Map(recentRecipeIds.map((id, index) => [id, index]))
    const term = search.trim().toLowerCase()
    return [...recipes]
      .filter((entry) => !term || entry.recipe.title?.toLowerCase().includes(term))
      .sort((a, b) => {
        const ra = rank.has(a.id) ? rank.get(a.id) : Infinity
        const rb = rank.has(b.id) ? rank.get(b.id) : Infinity
        if (ra !== rb) return ra - rb
        return (a.recipe.title ?? '').localeCompare(b.recipe.title ?? '')
      })
  }, [recipes, search, recentRecipeIds])

  const choose = async (entry) => {
    if (saving) return
    setSaving(true)
    try {
      await mealPlan.addToPlan(spaceId, day, entry, user)
      navigation.goBack()
    } catch (error) {
      setSaving(false)
      Alert.alert('Could not update the plan', 'Check your connection and try again.')
    }
  }

  return (
    <Screen edges={[]}>
      <FlatList
        data={sorted}
        keyExtractor={(entry) => String(entry.id)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="pb-10"
        ListHeaderComponent={
          <View className="gap-3 p-4">
            <Text className="text-sm text-muted-foreground">
              For {longWeekday(date)}, {shortDate(date)}
            </Text>
            <View className="justify-center">
              <View className="absolute left-3 z-10">
                <Icon as={Search} size={16} className="text-muted-foreground" />
              </View>
              <Input
                value={search}
                onChangeText={setSearch}
                placeholder="Search recipes"
                placeholderTextColor={colors.mutedForeground}
                clearButtonMode="while-editing"
                className="pl-9"
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text className="px-4 text-center text-sm text-muted-foreground">No recipes found.</Text>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => choose(item)}
            className="flex-row items-center gap-3 border-b border-border px-4 py-2.5 active:bg-accent"
          >
            <RecipeImage uri={item.recipe.image} className="h-12 w-12 rounded-md" iconSize={18} />
            <View className="flex-1">
              <Text className="font-medium" numberOfLines={1}>
                {item.recipe.title}
              </Text>
              {recentRecipeIds.includes(item.id) ? (
                <Text className="text-xs text-muted-foreground">Recently cooked</Text>
              ) : item.recipe.category?.label ? (
                <Text className="text-xs text-muted-foreground">{item.recipe.category.label}</Text>
              ) : null}
            </View>
          </Pressable>
        )}
      />
    </Screen>
  )
}

export default PickRecipeScreen
