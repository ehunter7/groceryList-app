import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import GroceryListScreen from '../screens/GroceryListScreen'
import SavedListScreen from '../screens/SavedListScreen'
import SavedListsScreen from '../screens/SavedListsScreen'
import route from './route'
import { useStackScreenOptions } from './stackOptions'

const Stack = createNativeStackNavigator()

const GroceriesNavigator = () => {
  const screenOptions = useStackScreenOptions()
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name={route.GROCERIES} component={GroceryListScreen} options={{ headerShown: false }} />
      <Stack.Screen name={route.SAVED_LISTS} component={SavedListsScreen} options={{ title: 'Saved lists' }} />
      <Stack.Screen name={route.SAVED_LIST} component={SavedListScreen} options={{ title: '' }} />
    </Stack.Navigator>
  )
}

export default GroceriesNavigator
