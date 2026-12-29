import { useEffect } from 'react'
import { useIsFocused } from '@react-navigation/native'
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

// A value that keeps running from 0 to 1. It stops while the screen isn't showing (to save
// battery) and when the phone has Reduce Motion on. `reverse` runs it back down again
// instead of jumping to 0.
export function useLoop(duration, { reverse = false } = {}) {
  const progress = useSharedValue(0)
  const focused = useIsFocused()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!focused || reduceMotion) return undefined
    progress.value = 0
    progress.value = withRepeat(
      withTiming(1, { duration, easing: reverse ? Easing.inOut(Easing.quad) : Easing.linear }),
      -1,
      reverse,
    )
    return () => cancelAnimation(progress)
  }, [focused, reduceMotion, duration, reverse])

  return progress
}
