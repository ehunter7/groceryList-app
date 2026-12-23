import React from 'react'
import { View } from 'react-native'
import { ChefHat } from 'lucide-react-native'

import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { Icon } from '@/components/ui/icon'
import Screen from '../components/Screen'
import route from '../navigation/route'

function WelcomeScreen({ navigation }) {
  return (
    <Screen edges={['top', 'bottom']} className="justify-between p-6">
      <View className="flex-1 items-center justify-center gap-4">
        <View className="h-16 w-16 items-center justify-center rounded-2xl bg-primary">
          <Icon as={ChefHat} size={32} className="text-primary-foreground" />
        </View>
        <Text className="text-3xl font-bold tracking-tight">Family Recipes</Text>
        <Text className="text-center text-muted-foreground">
          Save recipes from anywhere and share them with the people you cook for.
        </Text>
      </View>
      <View className="gap-3">
        <Button size="lg" onPress={() => navigation.navigate(route.REGISTER)}>
          <Text>Get started</Text>
        </Button>
        <Button size="lg" variant="outline" onPress={() => navigation.navigate(route.LOGIN)}>
          <Text>I already have an account</Text>
        </Button>
      </View>
    </Screen>
  )
}

export default WelcomeScreen
