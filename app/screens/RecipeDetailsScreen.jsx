import React, { useContext, useState } from 'react'
import { Alert, Pressable, ScrollView, View } from 'react-native'
import { ShoppingCart } from 'lucide-react-native'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { THEME } from '@/lib/theme'
import groceries from '../api/groceries'
import AuthContext from '../auth/context'
import { useGroceries } from '../groceries/GroceryContext'
import routes from '../navigation/route'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import RecipeImage from '../components/RecipeImage'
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
  const recipe = route.params.recipe
  const prep = minutes(recipe.prepTime)
  const cook = minutes(recipe.cookTime)
  const ingredients = (recipe.ingredients ?? []).filter((item) => item.content?.trim())
  const instructions = (recipe.instructions ?? []).filter((item) => item.content?.trim())
  const [gotIngredient, toggleIngredient] = useChecklist()
  const [doneStep, toggleStep] = useChecklist()
  const { user } = useContext(AuthContext)
  const { items } = useGroceries()
  const [adding, setAdding] = useState(false)
  const toBuy = ingredients.filter((item, index) => !gotIngredient[`${item.step}-${index}`])

  const handleAddToList = async () => {
    setAdding(true)
    try {
      const added = await groceries.addItems(
        user.family,
        toBuy.map((item) => item.content),
        items,
        { recipeTitle: recipe.title },
      )
      Alert.alert(
        'Grocery list updated',
        added ? `Added ${added} item${added === 1 ? '' : 's'}.` : 'Everything was already on the list.',
        [
          { text: 'OK' },
          { text: 'View list', onPress: () => navigation.navigate(routes.GROCERIES) },
        ],
      )
    } catch (error) {
      Alert.alert('Could not add to the list', 'Check your connection and try again.')
    } finally {
      setAdding(false)
    }
  }

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="never">
      <RecipeImage uri={recipe.image} className="h-80 w-full" />

      <View className="gap-6 px-4 pb-10 pt-5">
        <View className="gap-2">
          {recipe.category?.label ? (
            <Badge variant="secondary" className="self-start">
              <Text>{recipe.category.label}</Text>
            </Badge>
          ) : null}
          <Text className="text-3xl font-bold tracking-tight">{recipe.title}</Text>
          {recipe.description ? (
            <Text className="text-base leading-6 text-muted-foreground">{recipe.description}</Text>
          ) : null}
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
          {ingredients.length > 0 ? (
            <CardFooter className="flex-col items-stretch gap-2">
              <Button disabled={toBuy.length === 0 || adding} onPress={handleAddToList}>
                <ShoppingCart color={THEME.primaryForeground} size={16} />
                <Text>
                  {toBuy.length === ingredients.length
                    ? 'Add all to grocery list'
                    : `Add ${toBuy.length} to grocery list`}
                </Text>
              </Button>
              <Text className="text-center text-xs text-muted-foreground">
                Tick anything you already have and it won't be added.
              </Text>
            </CardFooter>
          ) : null}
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
