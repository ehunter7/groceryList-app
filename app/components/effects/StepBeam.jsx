import React, { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { EMBER, EMBER_DEEP } from './colors'

// Step number with a line down to the next step that lights up once the step is done
// (after Aceternity's Tracing Beam).
function StepBeam({ number, done, last }) {
  const colors = useThemeColors()
  const progress = useSharedValue(done ? 1 : 0)

  useEffect(() => {
    progress.value = withTiming(done ? 1 : 0, { duration: 450 })
  }, [done])

  const style = useAnimatedStyle(() => ({ height: `${progress.value * 100}%` }))

  return (
    <View className="items-center">
      <View
        className="h-7 w-7 items-center justify-center rounded-full border border-border"
        style={done ? { backgroundColor: EMBER_DEEP, borderColor: EMBER_DEEP } : undefined}
      >
        <Text className={cn('text-sm font-semibold', done && 'text-white')}>{number}</Text>
      </View>
      {last ? null : (
        <View style={{ flex: 1, width: 2, backgroundColor: colors.border }}>
          <Animated.View style={[{ width: 2, backgroundColor: EMBER }, style]} />
        </View>
      )}
    </View>
  )
}

export default StepBeam
