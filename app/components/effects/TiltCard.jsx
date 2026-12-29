import React, { useState } from 'react'
import { Pressable } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'

const SPRING = { damping: 14, stiffness: 180 }

// Pressable that leans toward the finger (after Aceternity's 3D Card). Children must not
// have their own buttons: the whole card is one tap target.
function TiltCard({ children, onPress, accessibilityLabel, style, maxTilt = 8 }) {
  const [size, setSize] = useState({ width: 1, height: 1 })
  const reduceMotion = useReducedMotion()
  const tiltX = useSharedValue(0)
  const tiltY = useSharedValue(0)
  const pressed = useSharedValue(0)

  const pressIn = ({ nativeEvent: { locationX, locationY } }) => {
    pressed.value = withTiming(1, { duration: 120 })
    if (reduceMotion) return
    tiltX.value = withSpring((0.5 - locationY / size.height) * 2 * maxTilt, SPRING)
    tiltY.value = withSpring((locationX / size.width - 0.5) * 2 * maxTilt, SPRING)
  }

  const pressOut = () => {
    pressed.value = withTiming(0, { duration: 300 })
    tiltX.value = withSpring(0, SPRING)
    tiltY.value = withSpring(0, SPRING)
  }

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { rotateX: `${tiltX.value}deg` },
      { rotateY: `${tiltY.value}deg` },
      { scale: 1 - pressed.value * 0.02 },
    ],
  }))

  return (
    <Pressable
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      onLayout={({ nativeEvent }) => setSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={style}
    >
      {/* pointerEvents none keeps the touch position measured from the card's own corner. */}
      <Animated.View pointerEvents="none" style={cardStyle}>
        {children}
      </Animated.View>
    </Pressable>
  )
}

export default TiltCard
