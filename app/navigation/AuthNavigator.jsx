import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import WelcomeScreen from '../screens/WelcomeScreen'
import LoginScreen from '../screens/LoginScreen'
import RegisterScreen from '../screens/RegisterScreen'
import route from './route'
import { useStackScreenOptions } from './stackOptions'

const Stack = createNativeStackNavigator()

const AuthNavigator = () => {
  const screenOptions = useStackScreenOptions()
  return (
    <Stack.Navigator screenOptions={{ ...screenOptions, title: '', headerBackTitle: 'Back' }}>
      <Stack.Screen name={route.WELCOME} component={WelcomeScreen} options={{ headerShown: false }} />
      <Stack.Screen name={route.LOGIN} component={LoginScreen} />
      <Stack.Screen name={route.REGISTER} component={RegisterScreen} />
    </Stack.Navigator>
  )
}

export default AuthNavigator
