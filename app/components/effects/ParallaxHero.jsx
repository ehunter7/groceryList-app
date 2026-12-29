import React from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import { useThemeColors } from '@/lib/theme'

// Scrolling page with a photo on top that moves slower than the page, stretches when
// pulled down, and melts into the background.
function ParallaxHero({ hero, height = 320, children }) {
  const colors = useThemeColors()
  const scrollY = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y
  })
  const heroStyle = useAnimatedStyle(() => {
    const y = scrollY.value
    return y < 0
      ? { transform: [{ translateY: y / 2 }, { scale: 1 - y / height }] }
      : { transform: [{ translateY: y * 0.4 }, { scale: 1 }] }
  })

  return (
    <Animated.ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      contentInsetAdjustmentBehavior="never"
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View style={{ height }}>
        <Animated.View style={[StyleSheet.absoluteFill, heroStyle]}>{hero}</Animated.View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 110 }}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
                <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#fade)" />
          </Svg>
        </View>
      </View>
      <View style={{ backgroundColor: colors.background }}>{children}</View>
    </Animated.ScrollView>
  )
}

export default ParallaxHero
