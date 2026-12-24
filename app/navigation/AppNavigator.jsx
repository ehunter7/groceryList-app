import React from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { BookOpen, ShoppingCart, User } from 'lucide-react-native'

import GroceryListScreen from '../screens/GroceryListScreen'
import { GroceryProvider, useGroceries } from '../groceries/GroceryContext'
import { MealPlanProvider } from '../mealPlan/MealPlanContext'
import { RecipesProvider } from '../recipes/RecipesContext'
import { SpaceProvider, useSpace } from '../spaces/SpaceContext'
import ActivityIndicator from '../components/ActivityIndicator'
import FeedNavigator from './FeedNavigator'
import AccountNavigator from './AccountNavigator'
import route from './route'
import { useThemeColors } from '@/lib/theme'

const Tab = createBottomTabNavigator()

function Tabs() {
  const colors = useThemeColors()
  const { items } = useGroceries()
  const remaining = items.filter((item) => !item.checked).length

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.foreground,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: colors.background },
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
        name={route.GROCERIES_TAB}
        component={GroceryListScreen}
        options={{
          title: 'Groceries',
          tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size - 2} />,
          tabBarBadge: remaining > 0 ? remaining : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.primary, color: colors.primaryForeground, fontSize: 10 },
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

// Waits for the person's spaces (and makes their personal one on first launch).
function SpaceGate({ children }) {
  const { loading } = useSpace()
  return loading ? <ActivityIndicator visible /> : children
}

const AppNavigator = () => (
  <SpaceProvider>
    <SpaceGate>
      <RecipesProvider>
        <GroceryProvider>
          <MealPlanProvider>
            <Tabs />
          </MealPlanProvider>
        </GroceryProvider>
      </RecipesProvider>
    </SpaceGate>
  </SpaceProvider>
)

export default AppNavigator
