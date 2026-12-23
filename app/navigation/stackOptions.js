import { useThemeColors } from '@/lib/theme'

// Shared look for native stack headers, following light/dark mode.
export const useStackScreenOptions = () => {
  const colors = useThemeColors()
  return {
    headerTintColor: colors.foreground,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: colors.background },
    headerTitleStyle: { fontWeight: '600', color: colors.foreground },
    contentStyle: { backgroundColor: colors.background },
  }
}
