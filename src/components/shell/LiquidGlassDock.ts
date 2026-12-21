import { captureDockBackdrop, type BackdropTile } from './dockBackdrop';
import { DOCK_TABS, paintDockGlyphs, tabCenter, type DockBounds } from './dockGlyphs';
import { DOCK_FRAGMENT_SHADER, DOCK_VERTEX_SHADER } from './liquidGlassShader';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const CANVAS_MARGIN = 24;
const CAPTURE_DEBOUNCE = 90;
const TILE_LOOKAHEAD = 240;

interface DockAppearance {
  activeIndex: number;
  shoppingCount: number;
  darkMode: boolean;
}

interface Graphics {
  program: WebGLProgram;
  buffer: WebGLBuffer;
  scene: WebGLTexture;
  glyphs: WebGLTexture;
  blurred: WebGLTexture;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

interface Spring {
  value: number;
  velocity: number;
  target: number;
}

function spring(value: number): Spring {
  return { value, velocity: 0, target: value };
}

function advanceSpring(s: Spring, dt: number, stiffness: number, damping: number) {
  s.velocity += (stiffness * (s.target - s.value) - damping * s.velocity) * dt;
  s.value += s.velocity * dt;
}

function settleSpring(s: Spring, tolerance: number) {
  if (Math.abs(s.value - s.target) > tolerance || Math.abs(s.velocity) > tolerance * 12) return false;
  s.value = s.target;
  s.velocity = 0;
  return true;
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to allocate a dock shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(error || 'Unable to compile dock shader');
  }
  return shader;
}

function createTexture(gl: WebGLRenderingContext, unit: number) {
  const texture = gl.createTexture();
  if (!texture) throw new Error('Unable to allocate a dock texture');
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function initializeGraphics(gl: WebGLRenderingContext): Graphics {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, DOCK_VERTEX_SHADER);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, DOCK_FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!program) throw new Error('Unable to allocate a dock program');
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(error || 'Unable to link dock shaders');
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  if (!buffer) throw new Error('Unable to allocate dock geometry');
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniforms: Graphics['uniforms'] = {};
  for (const name of ['sceneTex', 'glyphTex', 'blurTex', 'size', 'sceneSize', 'sceneOffset', 'background', 'ratio', 'isDark', 'lift', 'pointerX', 'bar', 'lens']) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  const scene = createTexture(gl, 0);
  const glyphs = createTexture(gl, 1);
  const blurred = createTexture(gl, 2);
  gl.uniform1i(uniforms.sceneTex, 0);
  gl.uniform1i(uniforms.glyphTex, 1);
  gl.uniform1i(uniforms.blurTex, 2);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

  return { program, buffer, scene, glyphs, blurred, uniforms };
}

function uploadTexture(gl: WebGLRenderingContext, unit: number, texture: WebGLTexture, source: HTMLCanvasElement) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
}

/**
 * The liquid-glass layer never replaces the application's content. It keeps a
 * bounded texture of the scroll surface and moves its sample coordinates with
 * the real scroll offset. Only material, glyphs and shadows are composited.
 */
export class LiquidGlassDock {
  private readonly gl: WebGLRenderingContext;
  private graphics: Graphics | null = null;
  private readonly glyphCanvas = document.createElement('canvas');
  private readonly glyphContext: CanvasRenderingContext2D;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly reducedTransparency = window.matchMedia('(prefers-reduced-transparency: reduce)');
  private readonly increasedContrast = window.matchMedia('(prefers-contrast: more)');
  private readonly resizeObserver: ResizeObserver;
  private readonly mutationObserver: MutationObserver;

  private bounds: DockBounds = { x: 0, y: 0, width: 1, height: 65 };
  private width = 1;
  private height = 1;
  private mainWidth = 0;
  private mainHeight = 0;
  private ratio = 1;
  private appearance: DockAppearance;
  private shownIndex: number;
  private readonly position = spring(0);
  private readonly lift = spring(0);
  private readonly stretch = spring(0);
  private pointerX = 0;
  private glyphDirty = true;

  private tile: BackdropTile | null = null;
  private tileDirty = false;
  private captureTimer: number | null = null;
  private capturing: AbortController | null = null;
  private capturePending = false;
  private captureFailed = false;
  private frameId: number | null = null;
  private lastFrame = 0;
  private disposed = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly nav: HTMLElement,
    private readonly main: HTMLElement,
    appearance: DockAppearance
  ) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
    const glyphContext = this.glyphCanvas.getContext('2d');
    if (!gl || !glyphContext) throw new Error('WebGL dock is unavailable');
    this.gl = gl;
    this.glyphContext = glyphContext;
    this.appearance = appearance;
    this.shownIndex = appearance.activeIndex;
    this.graphics = initializeGraphics(gl);

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(nav);
    this.resizeObserver.observe(main);
    this.mutationObserver = new MutationObserver(this.contentChanged);
    this.mutationObserver.observe(main, { subtree: true, childList: true, characterData: true, attributes: true });

    main.addEventListener('scroll', this.scroll, { passive: true });
    main.addEventListener('load', this.contentChanged, true);
    canvas.addEventListener('webglcontextlost', this.contextLost);
    canvas.addEventListener('webglcontextrestored', this.contextRestored);
    this.reducedMotion.addEventListener('change', this.preferencesChanged);
    this.reducedTransparency.addEventListener('change', this.preferencesChanged);
    this.increasedContrast.addEventListener('change', this.preferencesChanged);

    this.resize();
    document.fonts.ready.then(() => {
      if (this.disposed) return;
      this.glyphDirty = true;
      this.contentChanged();
      this.requestFrame();
    });
  }

  private get canRender() {
    return Boolean(this.graphics) && !this.reducedTransparency.matches && !this.increasedContrast.matches;
  }

  private get step() {
    return (this.bounds.width - 10) / DOCK_TABS.length;
  }

  private setRenderer(ready: boolean) {
    if (ready && this.nav.dataset.renderer !== 'webgl') this.nav.dataset.renderer = 'webgl';
    else if (!ready && this.nav.dataset.renderer) delete this.nav.dataset.renderer;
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
    const canvasRect = this.canvas.getBoundingClientRect();
    const navRect = this.nav.getBoundingClientRect();
    if (canvasRect.width < 1 || canvasRect.height < 1) return;
    const width = canvasRect.width;
    const height = canvasRect.height;
    const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const bounds = { x: navRect.left - canvasRect.left, y: navRect.top - canvasRect.top, width: navRect.width, height: navRect.height };
    const mainWidth = this.main.clientWidth;
    const mainHeight = this.main.clientHeight;
    const changed = width !== this.width || height !== this.height || ratio !== this.ratio ||
      bounds.width !== this.bounds.width || bounds.height !== this.bounds.height;
    const mainChanged = mainWidth !== this.mainWidth || mainHeight !== this.mainHeight;
    this.mainWidth = mainWidth;
    this.mainHeight = mainHeight;
    if (!changed) {
      if (mainChanged) this.invalidateBackdrop();
      return;
    }

    this.width = width;
    this.height = height;
    this.ratio = ratio;
    this.bounds = bounds;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    this.canvas.width = this.glyphCanvas.width = pixelWidth;
    this.canvas.height = this.glyphCanvas.height = pixelHeight;
    this.gl.viewport(0, 0, pixelWidth, pixelHeight);

    const x = tabCenter(bounds, this.appearance.activeIndex);
    this.position.value = this.position.target = this.pointerX = x;
    this.position.velocity = 0;
    this.glyphDirty = true;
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
      this.graphics = initializeGraphics(this.gl);
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      this.tileDirty = true;
      this.glyphDirty = true;
      this.captureFailed = false;
      if (!this.tile) this.queueCapture(0);
      this.requestFrame();
    } catch {
      this.setRenderer(false);
    }
  };

  private contentChanged = () => {
    this.captureFailed = false;
    this.queueCapture(CAPTURE_DEBOUNCE, true);
  };

  private scroll = () => {
    this.captureFailed = false;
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
    this.tileDirty = false;
    this.captureFailed = false;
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
        this.tileDirty = true;
        this.requestFrame();
      }
    } catch {
      if (!controller.signal.aborted && !this.disposed) {
        this.captureFailed = true;
        if (!this.tile) this.setRenderer(false);
      }
    } finally {
      if (this.capturing === controller) this.capturing = null;
      if (this.capturePending && !this.disposed) {
        this.capturePending = false;
        this.queueCapture(0);
      }
    }
  }

  update(appearance: DockAppearance) {
    const tabChanged = appearance.activeIndex !== this.appearance.activeIndex;
    const themeChanged = appearance.darkMode !== this.appearance.darkMode;
    if (appearance.shoppingCount !== this.appearance.shoppingCount || themeChanged) this.glyphDirty = true;
    this.appearance = appearance;
    if (tabChanged) this.release(appearance.activeIndex);
    if (themeChanged) this.invalidateBackdrop();
    else if (tabChanged) {
      // Keep the physical lens moving while the next tab's texture is prepared.
      this.captureFailed = false;
      this.cancelCapture();
      this.queueCapture(0);
    }
    this.requestFrame();
  }

  press(index: number, clientX: number) {
    this.position.target = tabCenter(this.bounds, index);
    this.pointerX = clientX - this.canvas.getBoundingClientRect().left;
    this.lift.target = 1;
    this.stretch.target = 0.08;
    this.requestFrame();
  }

  drag(clientX: number, distance: number) {
    const x = clientX - this.canvas.getBoundingClientRect().left;
    const first = tabCenter(this.bounds, 0);
    const last = tabCenter(this.bounds, DOCK_TABS.length - 1);
    this.pointerX = x;
    // The capsule offers resistance at either end of the track.
    this.position.target = x < first
      ? first + Math.max(-10, (x - first) * 0.19)
      : x > last ? last + Math.min(10, (x - last) * 0.19) : x;
    this.stretch.target = clamp(Math.abs(distance) / 150, 0.08, 0.75);
    this.requestFrame();
  }

  release(index: number) {
    this.position.target = tabCenter(this.bounds, index);
    this.lift.target = this.stretch.target = 0;
    this.requestFrame();
  }

  private requestFrame() {
    if (this.disposed || this.frameId !== null) return;
    this.lastFrame = performance.now();
    this.frameId = requestAnimationFrame(this.render);
  }

  private advanceMotion(now: number) {
    const dt = clamp((now - this.lastFrame) / 1000, 0.001, 0.045);
    this.lastFrame = now;
    if (this.reducedMotion.matches) {
      this.position.value = this.position.target;
      this.position.velocity = 0;
      this.lift.value = this.lift.velocity = this.stretch.value = this.stretch.velocity = 0;
      return false;
    }

    const steps = Math.ceil(dt / 0.008);
    for (let i = 0; i < steps; i++) {
      advanceSpring(this.position, dt / steps, this.lift.target ? 530 : 340, this.lift.target ? 34 : 27);
      advanceSpring(this.lift, dt / steps, 340, 25);
      advanceSpring(this.stretch, dt / steps, 390, 27);
    }

    const positionSettled = settleSpring(this.position, 0.02);
    const liftSettled = settleSpring(this.lift, 0.001);
    const stretchSettled = settleSpring(this.stretch, 0.001);
    return !positionSettled || !liftSettled || !stretchSettled;
  }

  private render = (now: number) => {
    this.frameId = null;
    if (this.disposed) return;
    const moving = this.advanceMotion(now);
    const highlightedIndex = clamp(Math.round((this.position.value - tabCenter(this.bounds, 0)) / this.step), 0, DOCK_TABS.length - 1);
    if (this.shownIndex !== highlightedIndex) {
      this.shownIndex = highlightedIndex;
      this.glyphDirty = true;
    }

    if (this.canRender && this.graphics) {
      const mainRect = this.main.getBoundingClientRect();
      const canvasRect = this.canvas.getBoundingClientRect();
      const totalHeight = Math.max(this.main.clientHeight, this.main.scrollHeight);
      const contentY = this.main.scrollTop + canvasRect.top - mainRect.top;
      const neededTop = clamp(contentY - CANVAS_MARGIN, 0, totalHeight);
      const neededBottom = clamp(contentY + canvasRect.height + CANVAS_MARGIN, 0, totalHeight);
      const tile = this.tile;
      const covered = tile && neededTop >= tile.top && neededBottom <= tile.top + tile.height;
      if (!covered) {
        if (tile) this.draw(tile, canvasRect.left - mainRect.left, contentY - tile.top);
        else this.setRenderer(false);
        if (!this.capturing) this.queueCapture(0);
      } else if (tile) {
        if ((tile.top > 0 && neededTop - tile.top < TILE_LOOKAHEAD) ||
            (tile.top + tile.height < totalHeight && tile.top + tile.height - neededBottom < TILE_LOOKAHEAD)) {
          if (!this.capturing) this.queueCapture(CAPTURE_DEBOUNCE);
        }
        this.draw(tile, canvasRect.left - mainRect.left, contentY - tile.top);
      }
    } else {
      this.setRenderer(false);
    }

    if (moving) this.frameId = requestAnimationFrame(this.render);
  };

  private draw(tile: BackdropTile, offsetX: number, offsetY: number) {
    const { graphics, gl, bounds, width, height, ratio, appearance } = this;
    if (!graphics) return;
    try {
      if (this.tileDirty) {
        uploadTexture(gl, 0, graphics.scene, tile.sharp);
        uploadTexture(gl, 2, graphics.blurred, tile.blurred);
        this.tileDirty = false;
      }
      if (this.glyphDirty) {
        this.glyphContext.setTransform(ratio, 0, 0, ratio, 0, 0);
        paintDockGlyphs(this.glyphContext, bounds, this.shownIndex, appearance.shoppingCount, appearance.darkMode);
        uploadTexture(gl, 1, graphics.glyphs, this.glyphCanvas);
        this.glyphDirty = false;
      }

      const lift = clamp(this.lift.value, 0, 1.08);
      const speed = Math.min(1, Math.abs(this.position.velocity) / 850);
      const stretch = clamp(this.stretch.value + speed * 0.6, 0, 1.3);
      const lensHeight = (bounds.height - 10) / 2 + lift * (9.5 - stretch * 1.3);
      const lensWidth = Math.max(lensHeight, (this.step - 3) / 2 + lift * (6.8 + stretch * 10));
      const lensY = bounds.y + bounds.height / 2 - lift * 2.3;
      const u = graphics.uniforms;
      gl.uniform2f(u.size, width, height);
      gl.uniform2f(u.sceneSize, tile.width, tile.height);
      gl.uniform2f(u.sceneOffset, offsetX, offsetY);
      gl.uniform1f(u.ratio, ratio);
      gl.uniform1f(u.isDark, appearance.darkMode ? 1 : 0);
      gl.uniform1f(u.lift, lift);
      gl.uniform1f(u.pointerX, this.pointerX);
      const background = appearance.darkMode ? [16, 16, 18] : [242, 244, 246];
      gl.uniform3f(u.background, background[0] / 255, background[1] / 255, background[2] / 255);
      gl.uniform4f(u.bar, bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, bounds.width / 2, bounds.height / 2);
      gl.uniform4f(u.lens, this.position.value, lensY, lensWidth, lensHeight);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      this.setRenderer(true);
    } catch {
      this.captureFailed = true;
      this.setRenderer(false);
    }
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
    this.canvas.removeEventListener('webglcontextlost', this.contextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.contextRestored);
    this.reducedMotion.removeEventListener('change', this.preferencesChanged);
    this.reducedTransparency.removeEventListener('change', this.preferencesChanged);
    this.increasedContrast.removeEventListener('change', this.preferencesChanged);
    if (this.graphics) {
      const { program, buffer, scene, blurred, glyphs } = this.graphics;
      this.gl.deleteTexture(scene);
      this.gl.deleteTexture(blurred);
      this.gl.deleteTexture(glyphs);
      this.gl.deleteBuffer(buffer);
      this.gl.deleteProgram(program);
    }
    this.tile = null;
  }
}
