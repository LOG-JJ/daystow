export const SPLASH_STATUS_COLOR = '#122184';
export const LIGHT_STATUS_COLOR = '#F2F4F6';
export const DARK_STATUS_COLOR = '#101012';

export function syncStatusBarColor(color: string) {
  // Other browser chrome uses this meta tag. iOS Home Screen apps sample .status-bar-tint.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}
