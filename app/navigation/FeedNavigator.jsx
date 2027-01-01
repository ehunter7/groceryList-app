import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import AddToListScreen from '../screens/AddToListScreen'
import ImportRecipeScreen from '../screens/ImportRecipeScreen'
import MealPlanScreen from '../screens/MealPlanScreen'
import PickRecipeScreen from '../screens/PickRecipeScreen'
import RecipeDetailsScreen from '../screens/RecipeDetailsScreen'
import RecipeEditScreen from '../screens/RecipeEditScreen'
import RecipesScreen from '../screens/RecipesScreen'
import route from './route'
import { useStackScreenOptions } from './stackOptions'

const Stack = createNativeStackNavigator()

// Everything reached from the Recipes tab. Add/edit, import, the recipe picker and the
// add-to-list picker open as sheets.
const FeedNavigator = () => {
  const screenOptions = useStackScreenOptions()
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name={route.RECIPES} component={RecipesScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name={route.RECIPE_DETAILS}
        component={RecipeDetailsScreen}
        options={{ title: '', headerBackTitle: 'Back', headerTransparent: true }}
      />
      <Stack.Screen
        name={route.MEAL_PLAN}
        component={MealPlanScreen}
        options={{ title: 'Meal plan', headerBackTitle: 'Recipes' }}
      />
      <Stack.Group screenOptions={{ presentation: 'modal' }}>
        <Stack.Screen name={route.RECIPE_EDIT} component={RecipeEditScreen} options={{ title: 'New recipe' }} />
        <Stack.Screen name={route.IMPORT_RECIPE} component={ImportRecipeScreen} options={{ title: 'Import recipe' }} />
        <Stack.Screen name={route.PICK_RECIPE} component={PickRecipeScreen} options={{ title: 'Choose a recipe' }} />
        <Stack.Screen name={route.ADD_TO_LIST} component={AddToListScreen} options={{ title: 'Add to grocery list' }} />
      </Stack.Group>
    </Stack.Navigator>
  )
}

export default FeedNavigator
