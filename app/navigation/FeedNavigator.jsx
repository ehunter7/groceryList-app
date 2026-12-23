import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import RecipesScreen from '../screens/RecipesScreen'
import RecipeDetailsScreen from '../screens/RecipeDetailsScreen'
import route from './route'
import { stackScreenOptions } from './stackOptions'

const Stack = createNativeStackNavigator()

const FeedNavigator = () => (
  <Stack.Navigator screenOptions={stackScreenOptions}>
    <Stack.Screen name={route.RECIPES} component={RecipesScreen} options={{ headerShown: false }} />
    <Stack.Screen
      name={route.RECIPE_DETAILS}
      component={RecipeDetailsScreen}
      options={{ title: '', headerBackTitle: 'Recipes', headerTransparent: true, headerShadowVisible: false }}
    />
  </Stack.Navigator>
)

export default FeedNavigator
