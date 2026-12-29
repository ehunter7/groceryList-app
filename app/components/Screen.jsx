import React from 'react'
import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { cn } from '@/lib/utils'
import { useThemeColors } from '@/lib/theme'
import EmberGlow from './effects/EmberGlow'

// Safe-area page wrapper. Screens under a native header pass edges={[]}; the tab bar
// already handles the bottom inset. Pages scroll inside a ScrollView/FlatList with
// keyboardShouldPersistTaps="handled", which closes the keyboard on taps outside a
// field (no touch wrapper here: wrapping a ScrollView in one can stop it scrolling).
// `glow` adds slow firelight behind the top of the page.
function Screen({ children, className, glow = false, edges = ['top'] }) {
  const colors = useThemeColors()
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.background }}>
      {glow ? <EmberGlow /> : null}
      <View className={cn('flex-1', !glow && 'bg-background', className)}>{children}</View>
    </SafeAreaView>
  )
}

export default Screen
