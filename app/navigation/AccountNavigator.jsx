import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import AccountScreen from '../screens/AccountScreen'
import FamilyScreen from '../screens/FamilyScreen'
import route from './route'
import { useStackScreenOptions } from './stackOptions'

const Stack = createNativeStackNavigator()

const AccountNavigator = () => {
  const screenOptions = useStackScreenOptions()
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name={route.ACCOUNT_HOME} component={AccountScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name={route.FAMILY}
        component={FamilyScreen}
        options={{ title: 'Spaces & families', headerBackTitle: 'Account' }}
      />
    </Stack.Navigator>
  )
}

export default AccountNavigator
