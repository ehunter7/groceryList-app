import { DarkTheme, DefaultTheme, type Theme } from "@react-navigation/native";
import { useColorScheme } from "nativewind";

// Same values as global.css, for places that need a plain color string
// (React Navigation, tab bar, status bar). Components should prefer classNames.
export const THEMES = {
  light: {
    background: "hsl(0, 0%, 100%)",
    foreground: "hsl(0, 0%, 3.9%)",
    card: "hsl(0, 0%, 100%)",
    primary: "hsl(0, 0%, 9%)",
    primaryForeground: "hsl(0, 0%, 98%)",
    muted: "hsl(0, 0%, 96.1%)",
    mutedForeground: "hsl(0, 0%, 45.1%)",
    destructive: "hsl(0, 84.2%, 60.2%)",
    border: "hsl(0, 0%, 89.8%)",
  },
  dark: {
    background: "hsl(0, 0%, 3.9%)",
    foreground: "hsl(0, 0%, 98%)",
    card: "hsl(0, 0%, 3.9%)",
    primary: "hsl(0, 0%, 98%)",
    primaryForeground: "hsl(0, 0%, 9%)",
    muted: "hsl(0, 0%, 14.9%)",
    mutedForeground: "hsl(0, 0%, 63.9%)",
    destructive: "hsl(0, 70.9%, 59.4%)",
    border: "hsl(0, 0%, 14.9%)",
  },
};

export type ThemeColors = typeof THEMES.light;

const navTheme = (base: Theme, colors: ThemeColors): Theme => ({
  ...base,
  colors: {
    ...base.colors,
    background: colors.background,
    border: colors.border,
    card: colors.card,
    notification: colors.destructive,
    primary: colors.primary,
    text: colors.foreground,
  },
});

export const NAV_THEMES = {
  light: navTheme(DefaultTheme, THEMES.light),
  dark: navTheme(DarkTheme, THEMES.dark),
};

// Current color strings for the active light/dark mode.
export function useThemeColors(): ThemeColors & { isDark: boolean } {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  return { ...(isDark ? THEMES.dark : THEMES.light), isDark };
}
