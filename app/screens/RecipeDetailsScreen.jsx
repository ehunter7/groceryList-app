import React, { useEffect, useLayoutEffect, useState } from 'react'
import { Alert, Linking, Pressable, View } from 'react-native'
import { CalendarPlus, Ellipsis, ExternalLink, ShoppingCart, UserRound } from 'lucide-react-native'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Icon } from '@/components/ui/icon'
import { Separator } from '@/components/ui/separator'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import API from '../api/api'
import mealPlan from '../api/mealPlan'
import { spaceLabel } from '../api/spaces'
import ParallaxHero from '../components/effects/ParallaxHero'
import SparkBurst from '../components/effects/SparkBurst'
import StepBeam from '../components/effects/StepBeam'
import StrikeText from '../components/effects/StrikeText'
import IconButton from '../components/IconButton'
import RecipeImage from '../components/RecipeImage'
import routes from '../navigation/route'
import { useRecipes } from '../recipes/RecipesContext'
import { useSpace } from '../spaces/SpaceContext'
import { useWithName } from '../spaces/useEditName'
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
  const { recipes, loading } = useRecipes()
  const { space, spaceId, spaces, me: user } = useSpace()
  const withName = useWithName()
  // Follow the live copy, so edits (by anyone) show and a deleted recipe closes.
  const live = recipes.find((item) => item.id === route.params.id)
  const entry = live ?? route.params
  const recipe = entry.recipe
  const prep = minutes(recipe.prepTime)
  const cook = minutes(recipe.cookTime)
  const ingredients = (recipe.ingredients ?? []).filter((item) => item.content?.trim())
  const instructions = (recipe.instructions ?? []).filter((item) => item.content?.trim())
  const [gotIngredient, toggleIngredient] = useChecklist()
  const [doneStep, toggleStep] = useChecklist()
  // The person who added a recipe can edit or delete it; recipes from before authors were
  // recorded belong to the space's owner.
  const canEdit = entry.addedBy?.id ? entry.addedBy.id === user.id : space?.ownerId === user.id
  const otherSpaces = spaces.filter((s) => s.id !== spaceId)

  useEffect(() => {
    if (!loading && !live) navigation.goBack()
  }, [loading, !!live])

  const copyTo = () =>
    showMenu({
      title: `Copy "${recipe.title}" to`,
      options: otherSpaces.map(spaceLabel),
      onSelect: (index) => {
        const target = otherSpaces[index]
        withName(target, async (author) => {
          try {
            await API.copyRecipe(entry, target.id, author)
            Alert.alert('Recipe copied', `It's now in ${spaceLabel(target)} too.`)
          } catch (error) {
            Alert.alert('Could not copy the recipe', 'Check your connection and try again.')
          }
        })
      },
    })

  const confirmDelete = () =>
    Alert.alert('Delete this recipe?', `"${recipe.title}" will be removed for everyone in ${spaceLabel(space)}.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          API.deleteRecipe(spaceId, entry.id).catch(() =>
            Alert.alert('Could not delete the recipe', 'Check your connection and try again.'),
          ),
      },
    ])

  const actions = [
    canEdit && { label: 'Edit recipe', run: () => navigation.navigate(routes.RECIPE_EDIT, { entry }) },
    otherSpaces.length > 0 && { label: 'Copy to…', run: copyTo },
    canEdit && { label: 'Delete recipe', run: confirmDelete, destructive: true },
  ].filter(Boolean)

  const openActions = () =>
    showMenu({
      title: recipe.title,
      options: actions.map((action) => action.label),
      destructiveIndex: actions.findIndex((action) => action.destructive),
      onSelect: (index) => actions[index].run(),
    })

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: actions.length
        ? () => (
            <IconButton variant="secondary" onPress={openActions} accessibilityLabel="Recipe actions">
              <Icon as={Ellipsis} size={16} />
            </IconButton>
          )
        : undefined,
    })
  }, [canEdit, entry, otherSpaces.length])

  // Pick one of the next 7 days, starting today.
  const handleAddToPlan = () => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i))
    showMenu({
      title: `Plan "${recipe.title}"`,
      options: days.map((day, i) => (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${longWeekday(day)}, ${shortDate(day)}`)),
      onSelect: async (index) => {
        try {
          await mealPlan.addToPlan(spaceId, toDayKey(days[index]), entry, user)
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
    <ParallaxHero hero={<RecipeImage uri={recipe.image} className="h-full w-full" />}>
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
          {/^https:\/\//i.test(recipe.sourceUrl ?? '') ? (
            <Pressable
              onPress={() =>
                Linking.openURL(recipe.sourceUrl).catch(() => Alert.alert('Could not open the link', 'Please try again.'))
              }
              accessibilityRole="link"
              className="flex-row items-center gap-1.5 self-start py-1"
            >
              <Icon as={ExternalLink} size={14} className="text-muted-foreground" />
              <Text className="text-sm text-muted-foreground underline">View original recipe</Text>
            </Pressable>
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
                    <SparkBurst active={checked}>
                      <Checkbox checked={checked} onCheckedChange={() => toggleIngredient(key)} />
                    </SparkBurst>
                    <View className="flex-1">
                      <StrikeText struck={checked}>{item.content}</StrikeText>
                    </View>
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
          <CardContent>
            {instructions.length === 0 ? (
              <Text className="text-sm text-muted-foreground">No steps listed.</Text>
            ) : (
              instructions.map((item, index) => {
                const key = `${item.step}-${index}`
                const done = !!doneStep[key]
                const last = index === instructions.length - 1
                return (
                  <Pressable key={key} onPress={() => toggleStep(key)} className="flex-row gap-3">
                    <StepBeam number={index + 1} done={done} last={last} />
                    <Text className={cn('flex-1 text-base leading-6', !last && 'pb-5', done && 'text-muted-foreground')}>
                      {item.content}
                    </Text>
                  </Pressable>
                )
              })
            )}
          </CardContent>
        </Card>
      </View>
    </ParallaxHero>
  )
}

export default RecipeDetailsScreen
