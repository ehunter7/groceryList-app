import React, { useState } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'

import { useThemeColors } from '@/lib/theme'
import { EMBER, EMBER_LIGHT } from './colors'
import SoftSpot from './SoftSpot'
import { useLoop } from './useLoop'

const SPOT = 260
const BORDER = 2

// Card outline with a glow that travels around it (after Aceternity's Moving Border).
function MovingBorder({ children, radius = 14, duration = 6000 }) {
  const colors = useThemeColors()
  const [size, setSize] = useState({ width: 0, height: 0 })
  const progress = useLoop(duration)
  const { width, height } = size

  const style = useAnimatedStyle(() => {
    // Walk clockwise around the rectangle from the top left corner.
    let d = progress.value * 2 * (width + height)
    let x = 0
    let y = 0
    if (d < width) {
      x = d
    } else if (d < width + height) {
      x = width
      y = d - width
    } else if (d < 2 * width + height) {
      x = 2 * width + height - d
      y = height
    } else {
      y = 2 * (width + height) - d
    }
    return { transform: [{ translateX: x - SPOT / 2 }, { translateY: y - SPOT / 2 }] }
  }, [width, height])

  return (
    <View
      onLayout={({ nativeEvent }) => setSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })}
      style={{ borderRadius: radius, padding: BORDER, overflow: 'hidden', backgroundColor: colors.border }}
    >
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, style]}>
        <SoftSpot size={SPOT} color={EMBER} />
        <View style={{ position: 'absolute', left: SPOT / 4, top: SPOT / 4 }}>
          <SoftSpot size={SPOT / 2} color={EMBER_LIGHT} />
        </View>
      </Animated.View>
      <View style={{ borderRadius: radius - BORDER, overflow: 'hidden', backgroundColor: colors.card }}>{children}</View>
    </View>
  )
}

export default MovingBorder
