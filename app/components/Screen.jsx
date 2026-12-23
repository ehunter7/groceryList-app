import React from 'react'
import { Keyboard, TouchableWithoutFeedback, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { cn } from '@/lib/utils'
import { THEME } from '@/lib/theme'

// Safe-area page wrapper. Screens under a native header pass edges={[]}; the tab bar
// already handles the bottom inset. Tapping outside a text field closes the keyboard.
function Screen({ children, className, edges = ['top'] }) {
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: THEME.background }}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View className={cn('flex-1 bg-background', className)}>{children}</View>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  )
}

export default Screen
