import { THEME } from '@/lib/theme'

// Shared look for native stack headers: plain background, hairline-free, dark tint.
export const stackScreenOptions = {
  headerTintColor: THEME.foreground,
  headerShadowVisible: false,
  headerStyle: { backgroundColor: THEME.background },
  headerTitleStyle: { fontWeight: '600' },
  contentStyle: { backgroundColor: THEME.background },
}
