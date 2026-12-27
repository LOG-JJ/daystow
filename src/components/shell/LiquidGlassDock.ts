import { captureDockBackdrop, type BackdropTile } from './dockBackdrop';
import { paintDockGlyphs } from './dockGlyphs';
import { DockGraphics } from './dockGraphics';
import { SPEC, Spring } from './dockMotion';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const CAPTURE_DEBOUNCE = 90;
const TILE_LOOKAHEAD = 240;

interface DockAppearance {
  activeIndex: number;
  shoppingCount: number;
  darkMode: boolean;
}

function canvas2D() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create dock canvas');
  return { canvas, ctx };
}

function settle(spring: Spring) {
  if (Math.abs(spring.x - spring.target) > 0.001 || Math.abs(spring.v) > 0.01) return false;
  spring.snap(spring.target);
  return true;
}

export class LiquidGlassDock {
  private readonly gl: WebGL2RenderingContext;
  private graphics: DockGraphics | null;
  private readonly scene = canvas2D();
  private readonly tabsInactive = canvas2D();
  private readonly tabsAccent = canvas2D();
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly reducedTransparency = window.matchMedia('(prefers-reduced-transparency: reduce)');
  private readonly increasedContrast = window.matchMedia('(prefers-contrast: more)');
  private readonly resizeObserver: ResizeObserver;
  private readonly mutationObserver: MutationObserver;

  private appearance: DockAppearance;
  private selectedIndex: number;
  private width = 0;
  private height = 0;
  private ratio = 1;
  private mainWidth = 0;
  private mainHeight = 0;
  private fullBarW = 0;
  private slotW = 0;
  private barCY = 0;
  private readonly sp = {
    lensX: new Spring(0, 290, 0.68),
    lensLift: new Spring(0, 340, 0.56),
    lensStretch: new Spring(0, 260, 0.55),
    barPullX: new Spring(0, 320, 0.62),
    barScale: new Spring(1, 360, 0.58),
    touchGlow: new Spring(0, 260, 0.85)
  };
  private isScrubbing = false;
  private lensPulseUntil = 0;
  private touchX = 0;
  private touchY = 0;
  private stretch = 0;
  private lift = 0;

  private sceneDirty = true;
  private tabsDirty = true;
  private tile: BackdropTile | null = null;
  private captureTimer: number | null = null;
  private capturing: AbortController | null = null;
  private capturePending = false;
  private captureFailed = false;
  private retryCount = 0;
  private frameId: number | null = null;
  private lastFrame = 0;
  private disposed = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly wrap: HTMLElement,
    private readonly main: HTMLElement,
    appearance: DockAppearance
  ) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) throw new Error('WebGL2 dock is unavailable');
    this.gl = gl;
    this.graphics = new DockGraphics(gl);
    this.appearance = appearance;
    this.selectedIndex = appearance.activeIndex;

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(canvas);
    this.resizeObserver.observe(main);
    this.mutationObserver = new MutationObserver(this.contentChanged);
    this.mutationObserver.observe(main, { subtree: true, childList: true, characterData: true, attributes: true });

    main.addEventListener('scroll', this.scroll, { passive: true });
    main.addEventListener('load', this.contentChanged, true);
    window.addEventListener('resize', this.resize);
    canvas.addEventListener('webglcontextlost', this.contextLost);
    canvas.addEventListener('webglcontextrestored', this.contextRestored);
    this.reducedMotion.addEventListener('change', this.preferencesChanged);
    this.reducedTransparency.addEventListener('change', this.preferencesChanged);
    this.increasedContrast.addEventListener('change', this.preferencesChanged);

    this.resize();
    document.fonts.ready.then(() => {
      if (this.disposed) return;
      this.tabsDirty = true;
      this.contentChanged();
      this.requestFrame();
    });
  }

  private get canRender() {
    return Boolean(this.graphics) && !this.reducedTransparency.matches && !this.increasedContrast.matches;
  }

  private slotCenterX = (i: number) => SPEC.marginX + SPEC.slotPad + this.slotW * (i + 0.5);

  private setRenderer(ready: boolean) {
    if (ready) this.wrap.dataset.renderer = 'webgl2';
    else delete this.wrap.dataset.renderer;
  }

  private preferencesChanged = () => {
    if (!this.canRender) {
      this.setRenderer(false);
      this.cancelCapture();
    } else {
      this.captureFailed = false;
      this.queueCapture(0);
    }
    this.requestFrame();
  };

  private resize = () => {
    if (this.disposed) return;
    const { width, height } = this.canvas.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const mainWidth = this.main.clientWidth;
    const mainHeight = this.main.clientHeight;
    const mainChanged = mainWidth !== this.mainWidth || mainHeight !== this.mainHeight;
    this.mainWidth = mainWidth;
    this.mainHeight = mainHeight;
    if (width === this.width && height === this.height && ratio === this.ratio) {
      if (mainChanged) this.invalidateBackdrop();
      return;
    }

    this.width = width;
    this.height = height;
    this.ratio = ratio;
    this.fullBarW = width - SPEC.marginX * 2;
    const innerW = this.fullBarW - SPEC.slotPad * 2;
    this.slotW = innerW / 4;
    const safeArea = height - SPEC.barUIHeight;
    this.barCY = height - (SPEC.marginBottom + safeArea) - SPEC.barHeight * 0.5;

    this.canvas.width = this.scene.canvas.width = Math.round(width * ratio);
    this.canvas.height = this.scene.canvas.height = Math.round(height * ratio);
    for (const tabs of [this.tabsInactive, this.tabsAccent]) {
      tabs.canvas.width = Math.round(width * 2);
      tabs.canvas.height = Math.round(height * 2);
    }
    this.graphics?.resize(this.canvas.width, this.canvas.height, width, height);
    this.sp.lensX.snap(this.slotCenterX(this.selectedIndex));
    this.touchX = this.sp.lensX.x;
    this.touchY = this.barCY;
    this.tabsDirty = true;
    this.invalidateBackdrop();
    this.requestFrame();
  };

  private contextLost = (event: Event) => {
    event.preventDefault();
    this.graphics = null;
    this.setRenderer(false);
    this.cancelCapture();
  };

  private contextRestored = () => {
    if (this.disposed) return;
    try {
      this.graphics = new DockGraphics(this.gl);
      this.graphics.resize(this.canvas.width, this.canvas.height, this.width, this.height);
      this.sceneDirty = this.tabsDirty = true;
      this.captureFailed = false;
      this.queueCapture(0);
      this.requestFrame();
    } catch (error) {
      console.warn('Daystow dock context restoration failed', error);
      this.graphics?.dispose();
      this.graphics = null;
      this.setRenderer(false);
    }
  };

  private contentChanged = () => {
    this.captureFailed = false;
    this.queueCapture(CAPTURE_DEBOUNCE, true);
  };

  private scroll = () => {
    this.captureFailed = false;
    this.sceneDirty = true;
    this.requestFrame();
  };

  private cancelCapture() {
    if (this.captureTimer !== null) window.clearTimeout(this.captureTimer);
    this.captureTimer = null;
    this.capturePending = false;
    this.capturing?.abort();
  }

  private invalidateBackdrop() {
    this.tile = null;
    this.sceneDirty = true;
    this.captureFailed = false;
    this.retryCount = 0;
    this.setRenderer(false);
    this.cancelCapture();
    this.queueCapture(0);
  }

  private queueCapture(delay: number, debounce = false) {
    if (this.disposed || !this.canRender || this.captureFailed) return;
    if (this.captureTimer !== null) {
      if (!debounce) return;
      window.clearTimeout(this.captureTimer);
    }
    this.captureTimer = window.setTimeout(() => {
      this.captureTimer = null;
      void this.capture();
    }, delay);
  }

  private async capture() {
    if (this.disposed || !this.canRender) return;
    if (this.capturing) {
      this.capturePending = true;
      return;
    }

    const controller = new AbortController();
    this.capturing = controller;
    const mainRect = this.main.getBoundingClientRect();
    const canvasRect = this.canvas.getBoundingClientRect();
    const center = this.main.scrollTop + canvasRect.top - mainRect.top + canvasRect.height / 2;

    try {
      const maxTextureSize = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number;
      const tile = await captureDockBackdrop(this.main, center, maxTextureSize, controller.signal);
      if (!this.disposed && !controller.signal.aborted) {
        this.tile = tile;
        this.retryCount = 0;
        this.sceneDirty = true;
        this.requestFrame();
      }
    } catch (error) {
      if (!controller.signal.aborted && !this.disposed) {
        // Never keep old content visible beneath the new tab. Use the CSS dock
        // until a fresh tile is available and bound automatic retries.
        this.tile = null;
        this.setRenderer(false);
        this.captureFailed = this.retryCount >= 2;
        if (!this.captureFailed) {
          this.retryCount++;
          this.queueCapture(500 * this.retryCount);
        }
        console.warn('Daystow dock backdrop capture failed', error);
      }
    } finally {
      if (this.capturing === controller) this.capturing = null;
      if (this.capturePending && !this.disposed) {
        this.capturePending = false;
        this.captureFailed = false;
        this.queueCapture(0);
      }
    }
  }

  update(appearance: DockAppearance) {
    const tabChanged = appearance.activeIndex !== this.appearance.activeIndex;
    const themeChanged = appearance.darkMode !== this.appearance.darkMode;
    if (appearance.shoppingCount !== this.appearance.shoppingCount || themeChanged) this.tabsDirty = true;
    this.appearance = appearance;
    if (tabChanged && appearance.activeIndex !== this.selectedIndex) this.release(appearance.activeIndex, true);
    if (themeChanged || tabChanged) this.invalidateBackdrop();
    this.requestFrame();
  }

  private trackTouch(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    this.touchX = clientX - rect.left;
    this.touchY = clientY - rect.top;
    return this.touchX;
  }

  press(clientX: number, clientY: number) {
    const x = this.trackTouch(clientX, clientY);
    const minC = this.slotCenterX(0);
    const maxC = this.slotCenterX(3);
    this.isScrubbing = true;
    this.sp.barScale.target = 1.018;
    this.sp.lensLift.target = 1.0;
    this.sp.lensX.target = clamp(x, minC - 8, maxC + 8);
    this.sp.touchGlow.target = 1;
    this.requestFrame();
  }

  drag(clientX: number, clientY: number) {
    const x = this.trackTouch(clientX, clientY);
    const minC = this.slotCenterX(0);
    const maxC = this.slotCenterX(3);
    const edge = clamp(x, minC, maxC);
    const over = x - edge;
    this.sp.lensX.target = edge + over * 0.24;
    this.sp.barPullX.target = clamp(over * 0.09, -7, 7);
    this.requestFrame();
  }

  release(index: number, shortTap = false) {
    this.isScrubbing = false;
    this.lensPulseUntil = shortTap && index !== this.selectedIndex ? performance.now() + 270 : 0;
    this.selectedIndex = index;
    this.sp.lensX.target = this.slotCenterX(index);
    this.sp.lensLift.target = 0;
    this.sp.barScale.target = 1.0;
    this.sp.barPullX.target = 0;
    this.sp.touchGlow.target = 0;
    this.requestFrame();
  }

  private requestFrame() {
    if (this.disposed || this.frameId !== null) return;
    this.lastFrame = performance.now();
    this.frameId = requestAnimationFrame(this.render);
  }

  private advanceMotion(now: number) {
    const dt = Math.max(0.001, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const { sp } = this;
    if (this.reducedMotion.matches) {
      sp.lensX.snap(sp.lensX.target);
      sp.lensLift.snap(0);
      sp.lensStretch.snap(0);
      sp.barScale.snap(1);
      sp.barPullX.snap(0);
      sp.touchGlow.snap(0);
      this.lift = this.stretch = 0;
      return false;
    }

    const prevVel = sp.lensX.v;
    sp.lensX.step(dt);
    const shouldLift = this.isScrubbing || now < this.lensPulseUntil || Math.abs(sp.lensX.v) > 165;
    sp.lensLift.target = shouldLift ? 1 : 0;
    const lift = clamp(sp.lensLift.step(dt), 0, 1);
    const speed = Math.abs(sp.lensX.v);
    const accel = (sp.lensX.v - prevVel) / dt;
    const targetStretch = Math.min(0.36, speed / 950 + Math.abs(accel) / 16000);
    sp.lensStretch.target = targetStretch * Math.min(1, lift);
    const stretch = Math.max(-0.08, sp.lensStretch.step(dt));
    sp.barPullX.step(dt);
    sp.barScale.step(dt);
    sp.touchGlow.step(dt);
    const settled = Object.values(sp).map(settle).every(Boolean);
    this.stretch = settled ? Math.max(-0.08, sp.lensStretch.x) : stretch;
    this.lift = settled ? clamp(sp.lensLift.x, 0, 1) : lift;
    return !settled || now < this.lensPulseUntil;
  }

  private render = (now: number) => {
    this.frameId = null;
    if (this.disposed) return;
    const moving = this.advanceMotion(now);
    if (this.canRender && this.graphics) {
      const mainRect = this.main.getBoundingClientRect();
      const canvasRect = this.canvas.getBoundingClientRect();
      const totalHeight = Math.max(this.main.clientHeight, this.main.scrollHeight);
      const contentY = this.main.scrollTop + canvasRect.top - mainRect.top;
      const neededTop = clamp(contentY, 0, totalHeight);
      const neededBottom = clamp(contentY + canvasRect.height, 0, totalHeight);
      const tile = this.tile;
      const covered = tile && neededTop >= tile.top && neededBottom <= tile.top + tile.height;
      if (!covered) {
        if (!this.capturing) this.queueCapture(0);
      } else if ((tile.top > 0 && neededTop - tile.top < TILE_LOOKAHEAD) ||
          (tile.top + tile.height < totalHeight && tile.top + tile.height - neededBottom < TILE_LOOKAHEAD)) {
        if (!this.capturing) this.queueCapture(CAPTURE_DEBOUNCE);
      }

      if (covered) {
        try {
          this.draw(tile, canvasRect.left - mainRect.left, contentY);
          this.setRenderer(true);
        } catch (error) {
          console.warn('Daystow dock rendering failed', error);
          this.setRenderer(false);
        }
      } else {
        this.setRenderer(false);
      }
    } else {
      this.setRenderer(false);
    }
    if (moving) this.frameId = requestAnimationFrame(this.render);
  };

  private draw(tile: BackdropTile, offsetX: number, contentY: number) {
    const { graphics, sp, width, height, ratio, appearance, barCY, fullBarW, slotW, lift, stretch } = this;
    if (!graphics) return;

    if (this.sceneDirty) {
      const { canvas, ctx } = this.scene;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = getComputedStyle(this.main).getPropertyValue('--tds-bg').trim() || '#f2f4f6';
      ctx.fillRect(0, 0, canvas.width / ratio, canvas.height / ratio);
      ctx.drawImage(tile.sharp, -offsetX, tile.top - contentY, tile.width, tile.height);
      graphics.updateScene(canvas, width, height);
      this.sceneDirty = false;
    }

    if (this.tabsDirty) {
      const bounds = { x: SPEC.marginX, y: barCY - SPEC.barHeight * 0.5, width: fullBarW, height: SPEC.barHeight };
      this.tabsInactive.ctx.setTransform(2, 0, 0, 2, 0, 0);
      this.tabsAccent.ctx.setTransform(2, 0, 0, 2, 0, 0);
      paintDockGlyphs(this.tabsInactive.ctx, bounds, false, appearance.shoppingCount, appearance.darkMode);
      paintDockGlyphs(this.tabsAccent.ctx, bounds, true, appearance.shoppingCount, appearance.darkMode);
      graphics.updateTabs(this.tabsInactive.canvas, this.tabsAccent.canvas);
      this.tabsDirty = false;
    }

    const baseLensW = slotW + lift * 22;
    const baseLensH = (SPEC.barHeight - SPEC.slotPad * 2) + lift * 18;
    const lensW = Math.min(fullBarW + 14, baseLensW * (1.0 + stretch * 0.95));
    const lensH = Math.max(48, baseLensH / (1.0 + Math.max(0, stretch) * 0.42));
    const restBarCX = width * 0.5;
    const barScale = sp.barScale.x;
    const barPullX = sp.barPullX.x;
    graphics.draw({
      width, height, darkMode: appearance.darkMode,
      cap: [restBarCX + barPullX, barCY, fullBarW * 0.5 * barScale, SPEC.barHeight * 0.5 * barScale],
      barXform: [restBarCX, barCY, barScale, barPullX],
      pill: [sp.lensX.x, barCY, slotW * 0.5, (SPEC.barHeight - SPEC.slotPad * 2) * 0.5],
      lens: [sp.lensX.x, barCY, lensW * 0.5, lensH * 0.5],
      lift, velocity: sp.lensX.v,
      touchX: this.touchX, touchY: this.touchY, touchGlow: sp.touchGlow.x
    });
  }

  dispose() {
    this.disposed = true;
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    this.cancelCapture();
    this.setRenderer(false);
    this.resizeObserver.disconnect();
    this.mutationObserver.disconnect();
    this.main.removeEventListener('scroll', this.scroll);
    this.main.removeEventListener('load', this.contentChanged, true);
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('webglcontextlost', this.contextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.contextRestored);
    this.reducedMotion.removeEventListener('change', this.preferencesChanged);
    this.reducedTransparency.removeEventListener('change', this.preferencesChanged);
    this.increasedContrast.removeEventListener('change', this.preferencesChanged);
    this.graphics?.dispose();
    this.tile = null;
  }
}
