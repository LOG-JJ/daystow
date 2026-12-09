/**
 * iOS standalone PWA status bar sync.
 *
 * iOS 26+ tints the Home Screen web app status bar by sampling the fixed element under it
 * (see `.status-bar-tint`), and only re-samples on certain triggers — a `theme-color` change is one.
 * Because theme switches crossfade (~360ms) and the splash fades out (~280ms), a sample taken at the
 * moment of the switch can catch the *old* colour and stick. So after things settle we flip
 * theme-color to an imperceptibly different shade and back, forcing one more sample.
 */

export const SPLASH_STATUS_COLOR = '#122184';
export const LIGHT_STATUS_COLOR = '#F2F4F6';
export const DARK_STATUS_COLOR = '#101012';

const RESAMPLE_DELAY_MS = 450;

let resampleTimer = 0;
let resampleFrame = 0;

function getThemeColorMeta(): HTMLMetaElement {
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  metas.forEach((el, i) => {
    if (i > 0) el.remove();
  });
  if (metas[0]) return metas[0];
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  document.head.appendChild(meta);
  return meta;
}

/** '#RRGGBB' → the same colour with the blue channel shifted by 1. */
function nudgeHex(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const b = n & 0xff;
  const nudged = (n & 0xffff00) | (b === 0xff ? b - 1 : b + 1);
  return `#${nudged.toString(16).padStart(6, '0').toUpperCase()}`;
}

export function syncStatusBarColor(color: string) {
  const meta = getThemeColorMeta();
  meta.setAttribute('content', color);

  window.clearTimeout(resampleTimer);
  cancelAnimationFrame(resampleFrame);
  resampleTimer = window.setTimeout(() => {
    resampleFrame = requestAnimationFrame(() => {
      meta.setAttribute('content', nudgeHex(color));
      resampleFrame = requestAnimationFrame(() => {
        meta.setAttribute('content', color);
      });
    });
  }, RESAMPLE_DELAY_MS);
}
