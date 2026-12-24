import React from 'react'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import SpaceSwitcher from './SpaceSwitcher'
import ThemeToggle from './ThemeToggle'

// Page title with action buttons on the right (light/dark toggle always last). Below it,
// an optional subtitle on the left and the space switcher under the buttons.
function PageHeader({ title, subtitle, children }) {
  return (
    <View className="gap-2 pt-2">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-3xl font-bold tracking-tight" numberOfLines={1}>
          {title}
        </Text>
        <View className="flex-row items-center gap-2">
          {children}
          <ThemeToggle />
        </View>
      </View>
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-sm text-muted-foreground" numberOfLines={1}>
          {subtitle}
        </Text>
        <SpaceSwitcher />
      </View>
    </View>
  )
}

export default PageHeader
