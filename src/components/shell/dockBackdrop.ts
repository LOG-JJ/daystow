const TILE_HEIGHT = 2200;

export interface BackdropTile {
  sharp: HTMLCanvasElement;
  blurred: HTMLCanvasElement;
  top: number;
  width: number;
  height: number;
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function blurSmallTexture(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const { width, height } = canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const pixels = image.data;
  const scratch = new Uint8ClampedArray(pixels.length);

  // A short separable binomial blur on the downsampled image avoids sparse
  // black text artifacts on WebKit versions without CanvasRenderingContext2D.filter.
  for (let pass = 0; pass < 4; pass++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const left = (y * width + Math.max(0, x - 1)) * 4;
        const right = (y * width + Math.min(width - 1, x + 1)) * 4;
        for (let channel = 0; channel < 4; channel++) {
          scratch[i + channel] = (pixels[left + channel] + 2 * pixels[i + channel] + pixels[right + channel]) / 4;
        }
      }
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const above = (Math.max(0, y - 1) * width + x) * 4;
        const below = (Math.min(height - 1, y + 1) * width + x) * 4;
        for (let channel = 0; channel < 4; channel++) {
          pixels[i + channel] = (scratch[above + channel] + 2 * scratch[i + channel] + scratch[below + channel]) / 4;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}

function blurBackdrop(sharp: HTMLCanvasElement, background: string, scale: number) {
  const blurred = createCanvas(sharp.width, sharp.height);
  const ctx = blurred.getContext('2d');
  if (!ctx) throw new Error('Cannot create the dock blur texture');

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, blurred.width, blurred.height);
  // Canvas filters make the core frosted and preserve the actual sharp scene at the rim.
  // Downsampling supplies the same continuous soft texture on older Canvas implementations.
  const supportsFilter = typeof ctx.filter === 'string';
  if (supportsFilter) {
    ctx.filter = 'blur(' + 8.5 * scale + 'px)';
    ctx.drawImage(sharp, 0, 0);
    ctx.filter = 'none';
  } else {
    const small = createCanvas(
      Math.max(1, Math.ceil(sharp.width / (6 * scale))),
      Math.max(1, Math.ceil(sharp.height / (6 * scale)))
    );
    const smallCtx = small.getContext('2d');
    if (!smallCtx) return blurred;
    let source = sharp;
    // Reduce in short steps so that small text and colorful edges are averaged.
    while (source.width > small.width * 2 && source.height > small.height * 2) {
      const half = createCanvas(Math.ceil(source.width / 2), Math.ceil(source.height / 2));
      const halfCtx = half.getContext('2d');
      if (!halfCtx) break;
      halfCtx.imageSmoothingQuality = 'high';
      halfCtx.drawImage(source, 0, 0, half.width, half.height);
      source = half;
    }
    smallCtx.imageSmoothingQuality = 'high';
    smallCtx.drawImage(source, 0, 0, small.width, small.height);
    blurSmallTexture(small, smallCtx);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, blurred.width, blurred.height);
  }
  return blurred;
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
  const scale = Math.min(1.5, window.devicePixelRatio || 1, maxTextureSize / Math.max(width, height));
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
  return { sharp, blurred: blurBackdrop(sharp, background, scale), top, width, height };
}
