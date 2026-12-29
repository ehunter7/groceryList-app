import React from 'react'
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg'

// A round patch of light that fades to nothing at its edge.
function SoftSpot({ size, color, opacity = 1 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="spot" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="0.5" stopColor={color} stopOpacity={opacity * 0.4} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx="50" cy="50" r="50" fill="url(#spot)" />
    </Svg>
  )
}

export default SoftSpot
