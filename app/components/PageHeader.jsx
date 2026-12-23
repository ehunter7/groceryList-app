import React from 'react'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import ThemeToggle from './ThemeToggle'

// Large page title with an optional subtitle and action buttons; the light/dark
// toggle is always last.
function PageHeader({ title, subtitle, children }) {
  return (
    <View className="flex-row items-center justify-between gap-3 pt-2">
      <View className="flex-1 gap-0.5">
        <Text className="text-3xl font-bold tracking-tight" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-sm text-muted-foreground" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center gap-2">
        {children}
        <ThemeToggle />
      </View>
    </View>
  )
}

export default PageHeader
