const TILE_HEIGHT = 2200;

export interface BackdropTile {
  sharp: HTMLCanvasElement;
  top: number;
  width: number;
  height: number;
}

/** Snapshot a bounded tile of the actual scrollable content in document coordinates. */
export async function captureDockBackdrop(
  main: HTMLElement,
  centerY: number,
  maxTextureSize: number,
  signal: AbortSignal
): Promise<BackdropTile> {
  const { default: html2canvas } = await import('html2canvas-pro');
  if (signal.aborted) throw new DOMException('Capture cancelled', 'AbortError');

  const width = Math.ceil(main.getBoundingClientRect().width);
  const totalHeight = Math.max(main.clientHeight, main.scrollHeight);
  const height = Math.min(totalHeight, TILE_HEIGHT);
  const top = Math.max(0, Math.min(totalHeight - height, Math.floor(centerY - height / 2)));
  const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1), maxTextureSize / Math.max(width, height));
  const background = getComputedStyle(main).getPropertyValue('--tds-bg').trim() || '#f2f4f6';

  const sharp = await html2canvas(main, {
    signal,
    backgroundColor: background,
    scale,
    width,
    height,
    y: top,
    logging: false,
    imageTimeout: 3000,
    // Only the scroll surface and the ancestors needed for its layout are cloned.
    // Stylesheets in the document head still provide Daystow's actual colors and fonts.
    ignoreElements: (element) =>
      document.body.contains(element) &&
      !main.contains(element) &&
      !element.contains(main),
    onclone: (clonedDocument, clonedMain) => {
      clonedDocument.documentElement.classList.remove('theme-transitioning');
      clonedMain.style.setProperty('width', width + 'px', 'important');
      clonedMain.style.setProperty('height', totalHeight + 'px', 'important');
      clonedMain.style.setProperty('max-height', 'none', 'important');
      clonedMain.style.setProperty('flex', 'none', 'important');
      clonedMain.style.setProperty('overflow', 'visible', 'important');
      clonedMain.style.setProperty('background-color', background, 'important');
      clonedMain.scrollTop = 0;

      const style = clonedDocument.createElement('style');
      style.textContent = '.tds-enter,.tds-bar { animation: none !important; opacity: 1 !important; transform: none !important; } .tds-ripple { display: none !important; }';
      clonedDocument.head.appendChild(style);
    }
  });

  if (signal.aborted) throw new DOMException('Capture cancelled', 'AbortError');
  return { sharp, top, width, height };
}
