/**
 * Brand tokens NgeGig — dark monochrome + neon lime.
 * Dipakai sebagai sumber kebenaran warna; `src/constants/theme.ts`
 * memetakan token ini ke Colors light/dark milik template.
 */
export const colors = {
  /** Aksen utama: CTA, tab aktif, reward, progres. */
  primary: '#C6FF32',
  /** Teks di atas primary — selalu hitam. */
  onPrimary: '#0A0A0A',

  background: '#0A0A0A',
  surface: '#141414',
  surfaceRaised: '#1E1E1E',
  border: '#262626',

  textPrimary: '#F5F5F5',
  textSecondary: '#A3A3A3',
  textDisabled: '#525252',

  danger: '#FF5C5C',
  warning: '#FFC24B',
  success: '#C6FF32',
} as const;

export type BrandColor = keyof typeof colors;
