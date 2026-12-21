import {
  CAPSULE_FRAGMENT_SHADER,
  DOCK_VERTEX_SHADER,
  GAUSSIAN_FRAGMENT_SHADER,
  LENS_FRAGMENT_SHADER
} from './liquidGlassShader';

type Vec4 = [number, number, number, number];

interface Program {
  handle: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

interface RenderTarget {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
}

export interface DockFrame {
  width: number;
  height: number;
  darkMode: boolean;
  cap: Vec4;
  barXform: Vec4;
  pill: Vec4;
  lens: Vec4;
  lift: number;
  velocity: number;
  touchX: number;
  touchY: number;
  touchGlow: number;
}

const refractAmount = 30;
const dispersion = 0.85;
const lensZoom = 1.15;
const blurPx = 2.4;
const blurMix = Math.min(1.0, blurPx / 4.2);
const blurStep = Math.max(0.25, blurPx * 0.42);

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create dock shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message || 'Unable to compile dock shader');
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext, fragmentSource: string, names: string[]): Program {
  const vertex = compile(gl, gl.VERTEX_SHADER, DOCK_VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const handle = gl.createProgram();
  if (!handle) throw new Error('Unable to create dock program');
  gl.attachShader(handle, vertex);
  gl.attachShader(handle, fragment);
  gl.linkProgram(handle);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(handle);
    gl.deleteProgram(handle);
    throw new Error(message || 'Unable to link dock program');
  }
  const uniforms: Program['uniforms'] = {};
  for (const name of names) uniforms[name] = gl.getUniformLocation(handle, name);
  return { handle, uniforms };
}

function createTexture(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture();
  if (!texture) throw new Error('Unable to create dock texture');
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function createTarget(gl: WebGL2RenderingContext): RenderTarget {
  const texture = createTexture(gl);
  const framebuffer = gl.createFramebuffer();
  if (!framebuffer) throw new Error('Unable to create dock framebuffer');
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { texture, framebuffer, width: 0, height: 0 };
}

export class DockGraphics {
  private readonly gaussian: Program;
  private readonly capsule: Program;
  private readonly lens: Program;
  private readonly scene: WebGLTexture;
  private readonly tabsInactive: WebGLTexture;
  private readonly tabsAccent: WebGLTexture;
  private readonly blurHorizontal: RenderTarget;
  private readonly blurVertical: RenderTarget;
  private readonly bar: RenderTarget;
  private readonly targets: RenderTarget[];

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.gaussian = createProgram(gl, GAUSSIAN_FRAGMENT_SHADER, ['u_tex', 'u_dir']);
    this.capsule = createProgram(gl, CAPSULE_FRAGMENT_SHADER, [
      'u_scene', 'u_blurred', 'u_res', 'u_isDark', 'u_refractAmt', 'u_dispersion',
      'u_blurMix', 'u_tintAlpha', 'u_touchPos', 'u_touchGlow', 'u_cap0'
    ]);
    this.lens = createProgram(gl, LENS_FRAGMENT_SHADER, [
      'u_fboBar', 'u_tabsInactive', 'u_tabsAccent', 'u_res', 'u_barUIRect',
      'u_barXform', 'u_pill', 'u_isDark', 'u_lens', 'u_lift',
      'u_refractAmt', 'u_dispersion', 'u_lensZoom', 'u_vel'
    ]);
    this.scene = createTexture(gl);
    this.tabsInactive = createTexture(gl);
    this.tabsAccent = createTexture(gl);
    this.blurHorizontal = createTarget(gl);
    this.blurVertical = createTarget(gl);
    this.bar = createTarget(gl);
    this.targets = [this.blurHorizontal, this.blurVertical, this.bar];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.SCISSOR_TEST);
  }

  resize(width: number, height: number, viewportWidth: number, viewportHeight: number) {
    const { gl } = this;
    for (const target of this.targets) {
      target.width = target === this.bar ? width : Math.max(1, Math.round(viewportWidth * 0.5));
      target.height = target === this.bar ? height : Math.max(1, Math.round(viewportHeight * 0.5));
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, target.width, target.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error('Incomplete dock framebuffer');
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private upload(texture: WebGLTexture, canvas: HTMLCanvasElement, premultiply: boolean) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  }

  private bindTexture(unit: number, texture: WebGLTexture, uniform: WebGLUniformLocation | null) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(uniform, unit);
  }

  private begin(program: Program, target: RenderTarget | null) {
    const { gl } = this;
    gl.useProgram(program.handle);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
    gl.viewport(0, 0, target?.width ?? gl.drawingBufferWidth, target?.height ?? gl.drawingBufferHeight);
  }

  private drawQuad() {
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
  }

  // Pass 1 and 2: separable Gaussian blur at half the viewport resolution.
  updateScene(canvas: HTMLCanvasElement, width: number, height: number) {
    this.upload(this.scene, canvas, false);
    this.begin(this.gaussian, this.blurHorizontal);
    this.bindTexture(0, this.scene, this.gaussian.uniforms.u_tex);
    this.gl.uniform2f(this.gaussian.uniforms.u_dir, blurStep / width, 0);
    this.drawQuad();

    this.begin(this.gaussian, this.blurVertical);
    this.bindTexture(0, this.blurHorizontal.texture, this.gaussian.uniforms.u_tex);
    this.gl.uniform2f(this.gaussian.uniforms.u_dir, 0, blurStep / height);
    this.drawQuad();
  }

  updateTabs(inactive: HTMLCanvasElement, accent: HTMLCanvasElement) {
    this.upload(this.tabsInactive, inactive, true);
    this.upload(this.tabsAccent, accent, true);
  }

  draw(frame: DockFrame) {
    const { gl, capsule, lens } = this;
    const { width, height, darkMode } = frame;
    const isDark = darkMode ? 1 : 0;

    // Pass 3: refract the scene into the main capsule, with no glyphs baked in.
    this.begin(capsule, this.bar);
    let u = capsule.uniforms;
    this.bindTexture(0, this.scene, u.u_scene);
    this.bindTexture(1, this.blurVertical.texture, u.u_blurred);
    gl.uniform2f(u.u_res, width, height);
    gl.uniform1f(u.u_isDark, isDark);
    gl.uniform1f(u.u_refractAmt, refractAmount);
    gl.uniform1f(u.u_dispersion, dispersion);
    gl.uniform1f(u.u_blurMix, blurMix);
    gl.uniform1f(u.u_tintAlpha, darkMode ? 0.24 : 0.22);
    gl.uniform2f(u.u_touchPos, frame.touchX, frame.touchY);
    gl.uniform1f(u.u_touchGlow, frame.touchGlow);
    gl.uniform4f(u.u_cap0, ...frame.cap);
    this.drawQuad();

    // Pass 4: composite both premultiplied tab layers and the moving droplet.
    this.begin(lens, null);
    u = lens.uniforms;
    this.bindTexture(0, this.bar.texture, u.u_fboBar);
    this.bindTexture(1, this.tabsInactive, u.u_tabsInactive);
    this.bindTexture(2, this.tabsAccent, u.u_tabsAccent);
    gl.uniform2f(u.u_res, width, height);
    gl.uniform4f(u.u_barUIRect, 0, 0, width, height);
    gl.uniform4f(u.u_barXform, ...frame.barXform);
    gl.uniform4f(u.u_pill, ...frame.pill);
    gl.uniform1f(u.u_isDark, isDark);
    gl.uniform4f(u.u_lens, ...frame.lens);
    gl.uniform1f(u.u_lift, frame.lift);
    gl.uniform1f(u.u_refractAmt, refractAmount);
    gl.uniform1f(u.u_dispersion, dispersion);
    gl.uniform1f(u.u_lensZoom, lensZoom);
    gl.uniform2f(u.u_vel, frame.velocity, 0);
    this.drawQuad();
  }

  dispose() {
    const { gl } = this;
    for (const program of [this.gaussian, this.capsule, this.lens]) gl.deleteProgram(program.handle);
    for (const texture of [this.scene, this.tabsInactive, this.tabsAccent]) gl.deleteTexture(texture);
    for (const target of this.targets) {
      gl.deleteFramebuffer(target.framebuffer);
      gl.deleteTexture(target.texture);
    }
  }
}
