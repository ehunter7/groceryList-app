import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'

import { useThemeColors } from '@/lib/theme'
import { EMBER, EMBER_LIGHT, EMBER_RED } from './colors'
import SoftSpot from './SoftSpot'
import { useLoop } from './useLoop'

function Drift({ size, color, opacity, left, top, dx, dy, duration }) {
  const progress = useLoop(duration, { reverse: true })
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: progress.value * dx },
      { translateY: progress.value * dy },
      { scale: 1 + progress.value * 0.2 },
    ],
  }))
  return (
    <Animated.View style={[{ position: 'absolute', left, top }, style]}>
      <SoftSpot size={size} color={color} opacity={opacity} />
    </Animated.View>
  )
}

// Slow firelight behind the top of a page (after Aceternity's Aurora Background).
function EmberGlow() {
  const { width } = useWindowDimensions()
  const { isDark } = useThemeColors()
  const strength = isDark ? 0.42 : 0.3

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { bottom: undefined, height: 340, overflow: 'hidden' }]}>
      <Drift size={width} color={EMBER} opacity={strength} left={-width * 0.35} top={-width * 0.5} dx={width * 0.3} dy={24} duration={9000} />
      <Drift size={width * 0.9} color={EMBER_LIGHT} opacity={strength} left={width * 0.45} top={-width * 0.45} dx={-width * 0.2} dy={30} duration={11000} />
      <Drift size={width * 0.7} color={EMBER_RED} opacity={strength * 0.6} left={width * 0.2} top={-width * 0.42} dx={width * 0.25} dy={-16} duration={13000} />
    </View>
  )
}

export default EmberGlow
