import React, { useEffect, useRef } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'

import { EMBER, EMBER_LIGHT, EMBER_RED } from './colors'

const COLORS = [EMBER, EMBER_LIGHT, EMBER_RED]
const COUNT = 9
const REACH = 20

function Spark({ index, progress }) {
  const angle = (index / COUNT) * 2 * Math.PI
  const reach = REACH * (index % 2 ? 0.7 : 1)
  const style = useAnimatedStyle(() => ({
    opacity: progress.value === 0 ? 0 : 1 - progress.value,
    transform: [
      { translateX: Math.cos(angle) * (6 + reach * progress.value) },
      { translateY: Math.sin(angle) * (6 + reach * progress.value) },
      { scale: 1 - progress.value * 0.6 },
    ],
  }))
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: '50%', top: '50%', width: 5, height: 5, margin: -2.5, borderRadius: 3 },
        { backgroundColor: COLORS[index % COLORS.length] },
        style,
      ]}
    />
  )
}

// Throws a few sparks from behind its child when `active` turns on (after Aceternity's
// Sparkles). Nothing happens for rows that are already on when they appear.
function SparkBurst({ active, children }) {
  const progress = useSharedValue(0)
  const reduceMotion = useReducedMotion()
  const wasActive = useRef(active)

  useEffect(() => {
    if (active && !wasActive.current && !reduceMotion) {
      progress.value = 0
      progress.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) })
    }
    wasActive.current = active
  }, [active, reduceMotion])

  return (
    <View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        {Array.from({ length: COUNT }, (_, index) => (
          <Spark key={index} index={index} progress={progress} />
        ))}
      </View>
      {children}
    </View>
  )
}

export default SparkBurst
