/** Document-level, opt-in themes for Xóm Grid and bundled Core widgets. */
export type ThemeMode = 'light' | 'dark' | 'system';
export type ThemePreset = 'xom' | 'shadcn' | 'heroui' | 'material' | 'antd' | 'fluent' | 'bootstrap' | 'daisyui';
export type ThemeDensity = 'compact' | 'comfortable' | 'spacious';
export interface ThemeTokens {
  /** Opaque #RGB or #RRGGBB. */
  accent?: string;
  surface?: string;
  surfaceAlt?: string;
  text?: string;
  muted?: string;
  border?: string;
  danger?: string;
  warning?: string;
  success?: string;
  info?: string;
  /** Standard CSS font-family list, no CSS functions. */
  fontFamily?: string;
  /** 12–20 CSS pixels. */
  fontSize?: number;
  /** 0–24 CSS pixels. */
  radius?: number;
  density?: ThemeDensity;
}
export interface ThemeOptions {
  mode?: ThemeMode;
  /** Independent appearance profile, defaults to Xóm Classic. */
  preset?: ThemePreset;
  /** Applied to the selected fixed mode, or both modes for system. */
  tokens?: ThemeTokens;
  /** Mode-specific overrides win over tokens. */
  light?: ThemeTokens;
  dark?: ThemeTokens;
}
export type ThemeInput = ThemeMode | ThemeOptions;
export interface ThemeState {
  readonly mode: ThemeMode;
  readonly preset: ThemePreset;
  /** Effective OS mode if mode is system. */
  readonly resolvedMode: 'light' | 'dark';
  /** Semantic API values (CSS-level overrides are not enumerated). */
  readonly tokens: Readonly<Required<ThemeTokens>>;
}
export interface ThemePresetPreview {
  readonly accent: string;
  readonly surface: string;
  readonly surfaceAlt: string;
  readonly radius: number;
  readonly density: ThemeDensity;
  readonly fontSize: number;
}
export interface ThemePresetInfo {
  readonly id: ThemePreset;
  readonly name: string;
  readonly description: string;
  readonly light: ThemePresetPreview;
  readonly dark: ThemePresetPreview;
}
/** Discover all available profiles, including default light/dark preview values. SSR-safe. */
export function getThemePresets(): readonly Readonly<ThemePresetInfo>[];
/** Applies the theme to the current browser document. No persistence. Throws for invalid palettes. */
export function setTheme(theme: ThemeInput): ThemeState;
/** Returns null if no theme is selected (safe on SSR). */
export function getTheme(): ThemeState | null;
/** Restores pre-existing document declarations the API replaced, if any. */
export function resetTheme(): ThemeState | null;
