import React, { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import Animated, { FadeInDown, FadeOut, FadeOutUp, useReducedMotion } from 'react-native-reanimated'

import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'

const HINT_MS = 3500
const overlay = { position: 'absolute', left: 13, right: 13, top: 0, bottom: 0, justifyContent: 'center' }

// Text box whose hint changes every few seconds, and whose text floats away when it's
// added (after Aceternity's Placeholders And Vanish Input). `sent` is { text, at } for the
// last thing added.
function VanishInput({ placeholders, value, sent, className, ...props }) {
  const [hint, setHint] = useState(0)
  const [ghost, setGhost] = useState(null)
  const focused = useIsFocused()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (value || !focused || reduceMotion) return undefined
    const timer = setInterval(() => setHint((current) => (current + 1) % placeholders.length), HINT_MS)
    return () => clearInterval(timer)
  }, [value, focused, reduceMotion, placeholders.length])

  // Shown for a moment, so that taking it away again plays the float-away animation.
  useEffect(() => {
    if (!sent || reduceMotion) return undefined
    setGhost(sent)
    const timer = setTimeout(() => setGhost(null), 60)
    return () => clearTimeout(timer)
  }, [sent, reduceMotion])

  return (
    <View className={className}>
      <Input value={value} accessibilityLabel={placeholders[0]} {...props} />
      <View pointerEvents="none" accessibilityElementsHidden style={[overlay, { overflow: 'hidden' }]}>
        {!value && !ghost ? (
          <Animated.View
            key={hint}
            entering={FadeInDown.duration(300)}
            exiting={FadeOut.duration(150)}
            style={{ position: 'absolute', left: 0, right: 0 }}
          >
            <Text className="text-muted-foreground" numberOfLines={1}>
              {placeholders[hint]}
            </Text>
          </Animated.View>
        ) : null}
      </View>
      <View pointerEvents="none" accessibilityElementsHidden style={overlay}>
        {ghost ? (
          <Animated.View key={ghost.at} exiting={FadeOutUp.duration(450)} style={{ position: 'absolute', left: 0, right: 0 }}>
            <Text numberOfLines={1}>{ghost.text}</Text>
          </Animated.View>
        ) : null}
      </View>
    </View>
  )
}

export default VanishInput
