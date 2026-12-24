/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

/**
 * NgeGig dark-only: skema light sengaja dipetakan ke palet dark yang sama
 * (lihat token brand di src/theme/colors.ts) supaya tidak ada flash putih
 * saat OS berada di mode terang.
 */
export const Colors = {
  light: {
    text: '#F5F5F5',
    background: '#0A0A0A',
    backgroundElement: '#141414',
    backgroundSelected: '#1E1E1E',
    textSecondary: '#A3A3A3',
    primary: '#C6FF32',
    onPrimary: '#0A0A0A',
    border: '#262626',
    danger: '#FF5C5C',
    warning: '#FFC24B',
  },
  dark: {
    text: '#F5F5F5',
    background: '#0A0A0A',
    backgroundElement: '#141414',
    backgroundSelected: '#1E1E1E',
    textSecondary: '#A3A3A3',
    primary: '#C6FF32',
    onPrimary: '#0A0A0A',
    border: '#262626',
    danger: '#FF5C5C',
    warning: '#FFC24B',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
