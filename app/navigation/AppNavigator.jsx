import React from 'react'
import { View } from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { BookOpen, Plus, ShoppingCart, User } from 'lucide-react-native'

import RecipeEditScreen from '../screens/RecipeEditScreen'
import GroceryListScreen from '../screens/GroceryListScreen'
import { GroceryProvider, useGroceries } from '../groceries/GroceryContext'
import FeedNavigator from './FeedNavigator'
import AccountNavigator from './AccountNavigator'
import route from './route'
import { THEME } from '@/lib/theme'

const Tab = createBottomTabNavigator()

function Tabs() {
  const { items } = useGroceries()
  const remaining = items.filter((item) => !item.checked).length

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: THEME.foreground,
        tabBarInactiveTintColor: THEME.mutedForeground,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarStyle: { borderTopColor: THEME.border, backgroundColor: THEME.background },
      }}
    >
      <Tab.Screen
        name={route.FEED}
        component={FeedNavigator}
        options={{
          title: 'Recipes',
          tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size - 2} />,
        }}
      />
      <Tab.Screen
        name={route.GROCERIES}
        component={GroceryListScreen}
        options={{
          title: 'Groceries',
          tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size - 2} />,
          tabBarBadge: remaining > 0 ? remaining : undefined,
          tabBarBadgeStyle: { backgroundColor: THEME.primary, color: THEME.primaryForeground, fontSize: 10 },
        }}
      />
      <Tab.Screen
        name={route.RECIPE_EDIT}
        component={RecipeEditScreen}
        options={{
          title: 'Add',
          tabBarIcon: ({ focused }) => (
            <View
              className="h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: focused ? THEME.foreground : THEME.primary }}
            >
              <Plus color={THEME.primaryForeground} size={20} />
            </View>
          ),
          tabBarLabel: () => null,
        }}
      />
      <Tab.Screen
        name={route.ACCOUNT}
        component={AccountNavigator}
        options={{
          title: 'Account',
          tabBarIcon: ({ color, size }) => <User color={color} size={size - 2} />,
        }}
      />
    </Tab.Navigator>
  )
}

const AppNavigator = () => (
  <GroceryProvider>
    <Tabs />
  </GroceryProvider>
)

export default AppNavigator
