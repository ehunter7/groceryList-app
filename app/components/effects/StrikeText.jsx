import React, { useEffect, useState } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

import { Text } from '@/components/ui/text'
import { useThemeColors } from '@/lib/theme'
import { cn } from '@/lib/utils'

function Strike({ line, index, count, progress, color }) {
  const style = useAnimatedStyle(() => {
    // Lines are crossed out one after another.
    const part = Math.min(1, Math.max(0, progress.value * count - index))
    return { width: line.width * part }
  })
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: line.x, top: line.y + line.height * 0.54, height: 1.5, borderRadius: 1 },
        { backgroundColor: color },
        style,
      ]}
    />
  )
}

// Text that gets crossed out with a stroke drawn from left to right, on every line.
// Until the line positions are known it uses a plain strike-through.
function StrikeText({ struck, className, children }) {
  const colors = useThemeColors()
  const [lines, setLines] = useState([])
  const progress = useSharedValue(struck ? 1 : 0)

  useEffect(() => {
    progress.value = withTiming(struck ? 1 : 0, { duration: 260 })
  }, [struck])

  return (
    <View>
      <Text
        className={cn('text-base', className, struck && 'text-muted-foreground', struck && !lines.length && 'line-through')}
        onTextLayout={({ nativeEvent }) => setLines(nativeEvent.lines)}
      >
        {children}
      </Text>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        {lines.map((line, index) => (
          <Strike
            key={index}
            line={line}
            index={index}
            count={lines.length}
            progress={progress}
            color={colors.mutedForeground}
          />
        ))}
      </View>
    </View>
  )
}

export default StrikeText
