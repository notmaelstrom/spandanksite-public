// Page background (--bg in globals.css) for each theme, used as the <meta name="theme-color">
// that tints the browser bar on Android Chrome. Keep in step with --bg if it changes.
export const THEME_COLORS = { light: '#eae4e1', dark: '#191919' } as const;

export type Theme = keyof typeof THEME_COLORS;

// Points the browser bar at the theme now showing. The tag is created by layout.tsx's inline script.
export function setThemeColor(theme: Theme) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
}
