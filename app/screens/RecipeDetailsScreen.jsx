import React, { useContext, useLayoutEffect, useState } from 'react'
import { Alert, Pressable, ScrollView, View } from 'react-native'
import { CalendarPlus, Pencil, ShoppingCart, UserRound } from 'lucide-react-native'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Icon } from '@/components/ui/icon'
import { Separator } from '@/components/ui/separator'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import mealPlan from '../api/mealPlan'
import AuthContext from '../auth/context'
import IconButton from '../components/IconButton'
import RecipeImage from '../components/RecipeImage'
import routes from '../navigation/route'
import { addDays, longWeekday, shortDate, toDayKey } from '../utility/dates'
import { showMenu } from '../utility/menu'
import { minutes } from '../utility/recipe'

// Tracks which rows have been ticked off while cooking (not saved).
const useChecklist = () => {
  const [done, setDone] = useState({})
  const toggle = (key) => setDone((current) => ({ ...current, [key]: !current[key] }))
  return [done, toggle]
}

function Stat({ label, value }) {
  return (
    <View className="flex-1 items-center gap-0.5 py-3">
      <Text className="text-lg font-semibold">{value}</Text>
      <Text className="text-xs uppercase tracking-wide text-muted-foreground">{label}</Text>
    </View>
  )
}

function RecipeDetailsScreen({ route, navigation }) {
  const entry = route.params
  const recipe = entry.recipe
  const { user } = useContext(AuthContext)
  const prep = minutes(recipe.prepTime)
  const cook = minutes(recipe.cookTime)
  const ingredients = (recipe.ingredients ?? []).filter((item) => item.content?.trim())
  const instructions = (recipe.instructions ?? []).filter((item) => item.content?.trim())
  const [gotIngredient, toggleIngredient] = useChecklist()
  const [doneStep, toggleStep] = useChecklist()
  const isAuthor = !!entry.addedBy?.id && entry.addedBy.id === user.id

  // Only the person who added a recipe can edit it.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: isAuthor
        ? () => (
            <IconButton
              variant="secondary"
              onPress={() => navigation.navigate(routes.RECIPE_EDIT, { entry })}
              accessibilityLabel="Edit recipe"
            >
              <Icon as={Pencil} size={16} />
            </IconButton>
          )
        : undefined,
    })
  }, [isAuthor, entry])

  // Pick one of the next 7 days, starting today.
  const handleAddToPlan = () => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i))
    showMenu({
      title: `Plan "${recipe.title}"`,
      options: days.map((day, i) => (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${longWeekday(day)}, ${shortDate(day)}`)),
      onSelect: async (index) => {
        try {
          await mealPlan.addToPlan(user.family, toDayKey(days[index]), entry, user)
          Alert.alert('Added to meal plan', undefined, [
            { text: 'OK' },
            { text: 'View plan', onPress: () => navigation.navigate(routes.MEAL_PLAN) },
          ])
        } catch (error) {
          Alert.alert('Could not update the plan', 'Check your connection and try again.')
        }
      },
    })
  }

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="never">
      <RecipeImage uri={recipe.image} className="h-80 w-full" />

      <View className="gap-6 px-4 pb-10 pt-5">
        <View className="gap-2">
          <View className="flex-row flex-wrap items-center gap-2">
            {recipe.category?.label ? (
              <Badge variant="secondary">
                <Text>{recipe.category.label}</Text>
              </Badge>
            ) : null}
            {entry.addedBy?.name ? (
              <View className="flex-row items-center gap-1">
                <Icon as={UserRound} size={13} className="text-muted-foreground" />
                <Text className="text-xs text-muted-foreground">Added by {entry.addedBy.name}</Text>
              </View>
            ) : null}
          </View>
          <Text className="text-3xl font-bold tracking-tight">{recipe.title}</Text>
          {recipe.description ? (
            <Text className="text-base leading-6 text-muted-foreground">{recipe.description}</Text>
          ) : null}
        </View>

        <View className="flex-row gap-2">
          <Button variant="outline" className="flex-1" onPress={handleAddToPlan}>
            <Icon as={CalendarPlus} size={16} />
            <Text>Add to plan</Text>
          </Button>
          <Button
            className="flex-1"
            disabled={ingredients.length === 0}
            onPress={() => navigation.navigate(routes.ADD_TO_LIST, { recipeIds: [entry.id] })}
          >
            <Icon as={ShoppingCart} size={16} />
            <Text>Add to list</Text>
          </Button>
        </View>

        {prep + cook > 0 ? (
          <View className="flex-row items-center rounded-xl border border-border">
            <Stat label="Prep" value={`${prep}m`} />
            <Separator orientation="vertical" className="h-8" />
            <Stat label="Cook" value={`${cook}m`} />
            <Separator orientation="vertical" className="h-8" />
            <Stat label="Total" value={`${prep + cook}m`} />
          </View>
        ) : null}

        <Card className="gap-4">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Ingredients</CardTitle>
            <Text className="text-sm text-muted-foreground">{ingredients.length}</Text>
          </CardHeader>
          <CardContent className="gap-1">
            {ingredients.length === 0 ? (
              <Text className="text-sm text-muted-foreground">No ingredients listed.</Text>
            ) : (
              ingredients.map((item, index) => {
                const key = `${item.step}-${index}`
                const checked = !!gotIngredient[key]
                return (
                  <Pressable
                    key={key}
                    onPress={() => toggleIngredient(key)}
                    className="flex-row items-center gap-3 py-2"
                  >
                    <Checkbox checked={checked} onCheckedChange={() => toggleIngredient(key)} />
                    <Text className={cn('flex-1 text-base', checked && 'text-muted-foreground line-through')}>
                      {item.content}
                    </Text>
                  </Pressable>
                )
              })
            )}
          </CardContent>
        </Card>

        <Card className="gap-4">
          <CardHeader>
            <CardTitle>Instructions</CardTitle>
          </CardHeader>
          <CardContent className="gap-4">
            {instructions.length === 0 ? (
              <Text className="text-sm text-muted-foreground">No steps listed.</Text>
            ) : (
              instructions.map((item, index) => {
                const key = `${item.step}-${index}`
                const done = !!doneStep[key]
                return (
                  <Pressable key={key} onPress={() => toggleStep(key)} className="flex-row gap-3">
                    <View
                      className={cn(
                        'h-7 w-7 items-center justify-center rounded-full border border-border',
                        done && 'border-primary bg-primary',
                      )}
                    >
                      <Text className={cn('text-sm font-semibold', done && 'text-primary-foreground')}>
                        {index + 1}
                      </Text>
                    </View>
                    <Text className={cn('flex-1 text-base leading-6', done && 'text-muted-foreground')}>
                      {item.content}
                    </Text>
                  </Pressable>
                )
              })
            )}
          </CardContent>
        </Card>
      </View>
    </ScrollView>
  )
}

export default RecipeDetailsScreen
