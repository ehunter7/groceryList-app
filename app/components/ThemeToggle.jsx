import React from 'react'
import { useColorScheme } from 'nativewind'
import { Moon, Sun } from 'lucide-react-native'

import { Icon } from '@/components/ui/icon'
import { saveColorScheme } from '../auth/preferences'
import IconButton from './IconButton'

// Switches between light and dark mode and remembers the choice on this phone.
function ThemeToggle() {
  const { colorScheme, setColorScheme } = useColorScheme()
  const isDark = colorScheme === 'dark'

  const toggle = () => {
    const next = isDark ? 'light' : 'dark'
    setColorScheme(next)
    saveColorScheme(next)
  }

  return (
    <IconButton onPress={toggle} accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
      <Icon as={isDark ? Sun : Moon} size={18} />
    </IconButton>
  )
}

export default ThemeToggle
