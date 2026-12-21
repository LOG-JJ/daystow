const GLSL_OPTICS_COMMON = `float sdCapsuleBox(vec2 p, vec2 c, vec2 halfSize, float radius) {
  vec2 d = abs(p - c) - (halfSize - vec2(radius));
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - radius;
}

float circleMap(float x) {
  float cx = clamp(x, 0.0, 1.0);
  return 1.0 - sqrt(max(0.0, 1.0 - cx * cx));
}

vec2 pxToUV(vec2 px, vec2 res) {
  return clamp(vec2(px.x / res.x, 1.0 - px.y / res.y), vec2(0.001), vec2(0.999));
}

// 7-Band Spectral Chromatic Dispersion (ROYGCBP: 각 RGB 채널 가중치 합 = 1.000)
vec3 sampleDispersed(sampler2D tex, vec2 basePx, vec2 refractVec, float dispAmt, vec2 res) {
  if (dispAmt < 0.01) {
    return texture(tex, pxToUV(basePx + refractVec, res)).rgb;
  }
  vec3 c0 = texture(tex, pxToUV(basePx + refractVec * (1.0 + 0.24 * dispAmt), res)).rgb;
  vec3 c1 = texture(tex, pxToUV(basePx + refractVec * (1.0 + 0.16 * dispAmt), res)).rgb;
  vec3 c2 = texture(tex, pxToUV(basePx + refractVec * (1.0 + 0.08 * dispAmt), res)).rgb;
  vec3 c3 = texture(tex, pxToUV(basePx + refractVec * (1.0                 ), res)).rgb;
  vec3 c4 = texture(tex, pxToUV(basePx + refractVec * (1.0 - 0.08 * dispAmt), res)).rgb;
  vec3 c5 = texture(tex, pxToUV(basePx + refractVec * (1.0 - 0.16 * dispAmt), res)).rgb;
  vec3 c6 = texture(tex, pxToUV(basePx + refractVec * (1.0 - 0.24 * dispAmt), res)).rgb;

  float r = c0.r * 0.30 + c1.r * 0.34 + c2.r * 0.28 + c6.r * 0.08;
  float g = c1.g * 0.14 + c2.g * 0.36 + c3.g * 0.36 + c4.g * 0.14;
  float b = c4.b * 0.32 + c5.b * 0.38 + c6.b * 0.30;
  return vec3(r, g, b);
}

vec3 applyVibrancy(vec3 col, float sat, float bright) {
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 vibrant = mix(vec3(luma), col, sat);
  return clamp(vibrant * bright, 0.0, 1.0);
}`;

export const DOCK_VERTEX_SHADER = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[4](
  vec2(-1.0, -1.0),
  vec2( 1.0, -1.0),
  vec2(-1.0,  1.0),
  vec2( 1.0,  1.0)
);
out vec2 v_uv;
void main() {
  vec2 p = POS[gl_VertexID];
  v_uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

export const GAUSSIAN_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform sampler2D u_tex;
uniform vec2 u_dir; // Horizontal: (blurStep / W, 0), Vertical: (0, blurStep / H)

void main() {
  const float w0 = 0.2270270270;
  const float w1 = 0.1945945946;
  const float w2 = 0.1216216216;
  const float w3 = 0.0540540541;
  const float w4 = 0.0162162162;

  vec4 col = texture(u_tex, v_uv) * w0;
  col += texture(u_tex, clamp(v_uv + u_dir * 1.0, 0.001, 0.999)) * w1;
  col += texture(u_tex, clamp(v_uv - u_dir * 1.0, 0.001, 0.999)) * w1;
  col += texture(u_tex, clamp(v_uv + u_dir * 2.0, 0.001, 0.999)) * w2;
  col += texture(u_tex, clamp(v_uv - u_dir * 2.0, 0.001, 0.999)) * w2;
  col += texture(u_tex, clamp(v_uv + u_dir * 3.0, 0.001, 0.999)) * w3;
  col += texture(u_tex, clamp(v_uv - u_dir * 3.0, 0.001, 0.999)) * w3;
  col += texture(u_tex, clamp(v_uv + u_dir * 4.0, 0.001, 0.999)) * w4;
  col += texture(u_tex, clamp(v_uv - u_dir * 4.0, 0.001, 0.999)) * w4;
  outColor = col;
}`;

export const CAPSULE_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_scene;
uniform sampler2D u_blurred;
uniform vec2 u_res;
uniform float u_isDark;
uniform float u_refractAmt;
uniform float u_dispersion;
uniform float u_blurMix;
uniform float u_tintAlpha;
uniform vec2 u_touchPos;
uniform float u_touchGlow;

// Main Full-Width Tab Bar Capsule: (cx, cy, halfW, halfH)
uniform vec4 u_cap0;

${GLSL_OPTICS_COMMON}

vec3 compositeGlassCapsule(
  vec3 bgCol, vec2 p, vec4 cap,
  float refractHeight, float refractAmount, float dispScale
) {
  float r = min(cap.z, cap.w);
  float sd = sdCapsuleBox(p, cap.xy, cap.zw, r);

  // 1. Ambient Elevation + Contact Shadow
  vec2 shP = p - vec2(0.0, 9.0);
  float sdSh = sdCapsuleBox(shP, cap.xy, cap.zw * 0.99, r * 0.99);
  float shadowMask = exp(-max(sdSh, 0.0) * 0.072) * (1.0 - smoothstep(-1.0, 1.0, -sd));
  vec3 col = bgCol * (1.0 - shadowMask * mix(0.19, 0.56, u_isDark));

  float sdContact = sdCapsuleBox(p - vec2(0.0, 2.5), cap.xy, cap.zw, r);
  float contactMask = exp(-max(sdContact, 0.0) * 0.24) * (1.0 - smoothstep(-1.0, 1.0, -sd));
  col *= (1.0 - contactMask * mix(0.09, 0.30, u_isDark));

  // 2. Anti-Aliased SDF Mask & Gradient
  float inside = 1.0 - smoothstep(-0.6, 0.6, sd);
  if (inside <= 0.001) return col;

  float eps = 0.75;
  float gx = sdCapsuleBox(p + vec2(eps, 0.0), cap.xy, cap.zw, r) - sdCapsuleBox(p - vec2(eps, 0.0), cap.xy, cap.zw, r);
  float gy = sdCapsuleBox(p + vec2(0.0, eps), cap.xy, cap.zw, r) - sdCapsuleBox(p - vec2(0.0, eps), cap.xy, cap.zw, r);
  vec2 grad = vec2(gx, gy);
  grad /= max(length(grad), 1e-5);

  float inset = max(0.0, -sd);

  // 3. Convex Bezel Refraction (circleMap)
  vec2 refractVec = vec2(0.0);
  float rimZone = 0.0;
  if (inset < refractHeight) {
    float u = clamp(1.0 - inset / refractHeight, 0.0, 1.0);
    float mag = circleMap(u);
    vec2 radial = p - cap.xy;
    radial /= max(length(radial), 1e-5);
    vec2 bentNormal = normalize(mix(grad, radial, 0.16));
    refractVec = -bentNormal * (mag * refractAmount);
    rimZone = mag;
  }

  // 4. Sharp + Blurred Backdrop Sampling with 7-Band Dispersion
  float localDisp = dispScale * smoothstep(0.06, 0.95, rimZone);
  vec3 sharpRef = sampleDispersed(u_scene, p, refractVec, localDisp, u_res);
  vec3 blurRef  = sampleDispersed(u_blurred, p, refractVec, localDisp * 0.75, u_res);
  float adaptiveBlur = u_blurMix * (1.0 - rimZone * 0.45);
  vec3 glassCol = mix(sharpRef, blurRef, clamp(adaptiveBlur, 0.0, 1.0));

  // 5. Vibrancy, Veil Tint & Internal Curvature Shading
  glassCol = applyVibrancy(glassCol, mix(1.48, 1.62, u_isDark), mix(1.05, 1.08, u_isDark));
  float luma = dot(glassCol, vec3(0.2126, 0.7152, 0.0722));
  vec3 veilColor = mix(vec3(1.0), vec3(0.11, 0.115, 0.14), u_isDark);
  glassCol = mix(glassCol, veilColor, u_tintAlpha);

  float vertGrad = clamp((p.y - (cap.y - cap.w)) / (2.0 * cap.w), 0.0, 1.0);
  glassCol += vec3(1.0) * (1.0 - vertGrad) * mix(0.08, 0.055, u_isDark);
  glassCol -= vec3(0.05) * vertGrad * mix(0.25, 0.4, u_isDark);

  // 6. Opposing Diagonal Fresnel Specular Rim + Hairline
  float rimBand = exp(-inset * 0.85);
  float innerGlow = exp(-inset * 0.22) * 0.24;
  vec2 lightDir = normalize(vec2(-0.58, -0.81));
  float dTopLeft = max(0.0, dot(grad, lightDir));
  float dBotRight = max(0.0, dot(grad, -lightDir));

  float specWeight = pow(dTopLeft, 1.55) * 0.95 + pow(dBotRight, 1.9) * 0.56 + 0.16;
  vec3 rimTint = mix(vec3(1.0), glassCol * 1.4 + vec3(0.35), 0.22);
  float rimStrength = mix(0.88, 0.54, u_isDark) * mix(0.85, 1.12, 1.0 - luma * 0.35);
  glassCol += rimTint * (rimBand * specWeight * rimStrength + innerGlow * specWeight * 0.26);

  float hairline = smoothstep(1.3, 0.0, inset) * mix(0.11, 0.16, u_isDark);
  glassCol = mix(glassCol, mix(vec3(0.0), vec3(1.0), u_isDark), hairline * (1.0 - specWeight * 0.7));

  // 7. Interactive Touch Illumination
  if (u_touchGlow > 0.005) {
    float td = length(p - u_touchPos);
    float radialGlow = exp(-td * 0.015) * 0.17 + 0.045;
    glassCol += vec3(1.0) * radialGlow * u_touchGlow * mix(0.75, 0.55, u_isDark);
  }

  return mix(col, clamp(glassCol, 0.0, 1.0), inside);
}

void main() {
  vec2 p = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
  vec3 col = texture(u_scene, v_uv).rgb;

  // Bottom edge subtle fade (keeps refracted list items sharp)
  vec3 edgeBg = mix(vec3(1.0), vec3(0.0), u_isDark);
  float botFade = smoothstep(u_res.y - 100.0, u_res.y, p.y) * mix(0.28, 0.45, u_isDark);
  col = mix(col, edgeBg, botFade);

  col = compositeGlassCapsule(col, p, u_cap0, 18.5, u_refractAmt, u_dispersion);
  outColor = vec4(col, 1.0);
}`;

export const LENS_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_fboBar;
uniform sampler2D u_tabsInactive; // Premultiplied 2x-DPI 비활성 4탭 + 장보기 레드 뱃지
uniform sampler2D u_tabsAccent;   // Premultiplied 2x-DPI 액센트 블루 4탭 + 장보기 레드 뱃지
uniform vec2 u_res;
uniform vec4 u_barUIRect;         // (0, H - BAR_UI_H, W, BAR_UI_H)
uniform vec4 u_barXform;          // (restBarCX, barCY, barScale, barPullX)
uniform vec4 u_pill;              // Resting pill: (cx, cy, halfW, halfH)
uniform float u_isDark;

uniform vec4 u_lens;              // Lifted droplet: (cx, cy, halfW, halfH)
uniform float u_lift;
uniform float u_refractAmt;
uniform float u_dispersion;
uniform float u_lensZoom;
uniform vec2 u_vel;

${GLSL_OPTICS_COMMON}

vec4 sampleTabTex(sampler2D tex, vec2 screenP) {
  vec2 restCenter = u_barXform.xy;
  float barScale = u_barXform.z;
  float barPullX = u_barXform.w;
  vec2 tabP = (screenP - vec2(restCenter.x + barPullX, restCenter.y)) / barScale + restCenter;
  vec2 uv = (tabP - u_barUIRect.xy) / u_barUIRect.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  return texture(tex, vec2(uv.x, 1.0 - uv.y));
}

void main() {
  vec2 p = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
  vec3 base = texture(u_fboBar, v_uv).rgb;

  float r = min(u_lens.z, u_lens.w);
  float sd = (u_lift > 0.004 && u_lens.z >= 4.0) ? sdCapsuleBox(p, u_lens.xy, u_lens.zw, r) : 999.0;

  // 1. Elevated Droplet Shadow
  vec3 col = base;
  if (u_lift > 0.004 && u_lens.z >= 4.0) {
    vec2 shP = p - vec2(0.0, 6.5 * u_lift);
    float sdSh = sdCapsuleBox(shP, u_lens.xy, u_lens.zw * 0.98, r * 0.98);
    float shMask = exp(-max(sdSh, 0.0) * 0.11) * (1.0 - smoothstep(-0.8, 0.8, -sd));
    col *= (1.0 - shMask * mix(0.22, 0.58, u_isDark) * u_lift);
  }

  // 2. Base Un-magnified Tabs & Resting Selection Pill
  float pr = min(u_pill.z, u_pill.w);
  float sdPill = sdCapsuleBox(p, u_pill.xy, u_pill.zw, pr);
  float restFade = clamp(1.0 - u_lift * 1.55, 0.0, 1.0);
  float inPill = (1.0 - smoothstep(-0.6, 0.6, sdPill)) * restFade;

  if (inPill > 0.001) {
    vec3 pillBg = mix(vec3(0.0), vec3(1.0), u_isDark);
    col = mix(col, pillBg, mix(0.068, 0.145, u_isDark) * inPill);
  }

  vec4 tabInact = sampleTabTex(u_tabsInactive, p);
  vec4 tabAct   = sampleTabTex(u_tabsAccent, p);
  vec4 baseTab  = mix(tabInact, tabAct, inPill);
  col = baseTab.rgb + col * (1.0 - baseTab.a);

  if (u_lift <= 0.004 || u_lens.z < 4.0) {
    outColor = vec4(col, 1.0);
    return;
  }

  // 3. Anti-Aliased Crystal Droplet Mask
  float inside = 1.0 - smoothstep(-0.55, 0.55, sd);
  if (inside <= 0.001) {
    outColor = vec4(col, 1.0);
    return;
  }

  float eps = 0.75;
  float gx = sdCapsuleBox(p + vec2(eps, 0.0), u_lens.xy, u_lens.zw, r) - sdCapsuleBox(p - vec2(eps, 0.0), u_lens.xy, u_lens.zw, r);
  float gy = sdCapsuleBox(p + vec2(0.0, eps), u_lens.xy, u_lens.zw, r) - sdCapsuleBox(p - vec2(0.0, eps), u_lens.xy, u_lens.zw, r);
  vec2 grad = vec2(gx, gy);
  grad /= max(length(grad), 1e-5);

  float inset = max(0.0, -sd);
  float bezelH = min(r * 0.88, 22.0);

  // 4. Background & Base Capsule Magnification + Bezel Refraction + 7-Band Dispersion
  float zoomFactor = 1.0 + (u_lensZoom - 1.0) * u_lift;
  vec2 rel = p - u_lens.xy;
  vec2 magOffset = -rel * (1.0 - 1.0 / zoomFactor);
  vec2 radial = rel / max(length(rel), 1e-5);
  vec2 nrm = normalize(mix(grad, radial, 0.24));

  vec2 bezelOffset = vec2(0.0);
  float rimCurve = 0.0;
  if (inset < bezelH) {
    float u = clamp(1.0 - inset / bezelH, 0.0, 1.0);
    rimCurve = circleMap(u);
    bezelOffset = -nrm * (rimCurve * (u_refractAmt * 1.18 + 6.0) * u_lift);
  }

  vec2 totalRefract = magOffset + bezelOffset;
  float dispStrength = (u_dispersion * 1.35) * smoothstep(0.04, 0.95, rimCurve) * u_lift;
  vec3 lensCol = sampleDispersed(u_fboBar, p, totalRefract, dispStrength, u_res);
  lensCol = applyVibrancy(lensCol, 1.18, mix(1.03, 1.09, u_isDark));

  // 5. Monotonic Dual-Tab Magnification & Meniscus Bend (Both Overlapping Tabs + Badge!)
  float uiBezelH = min(r * 0.72, 16.0);
  float uiRim = 0.0;
  vec2 uiBezelOffset = vec2(0.0);
  if (inset < uiBezelH) {
    float uu = clamp(1.0 - inset / uiBezelH, 0.0, 1.0);
    uiRim = circleMap(uu);
    uiBezelOffset = -nrm * (uiRim * uiBezelH * 0.30 * u_lift);
  }

  vec2 uiRefract = magOffset + uiBezelOffset;
  vec2 uiDisp = -nrm * (1.85 * smoothstep(0.08, 0.95, uiRim) * u_dispersion * u_lift);

  vec4 tR = sampleTabTex(u_tabsAccent, p + uiRefract + uiDisp);
  vec4 tG = sampleTabTex(u_tabsAccent, p + uiRefract);
  vec4 tB = sampleTabTex(u_tabsAccent, p + uiRefract - uiDisp);

  lensCol.r = tR.r + lensCol.r * (1.0 - tR.a);
  lensCol.g = tG.g + lensCol.g * (1.0 - tG.a);
  lensCol.b = tB.b + lensCol.b * (1.0 - tB.a);

  // 6. Crystal Droplet Specular Rim, Top Meniscus Sheen & Bottom Caustics
  vec2 velTilt = clamp(u_vel * 0.00035, -0.25, 0.25);
  vec2 lightDir = normalize(vec2(-0.52 + velTilt.x, -0.85));
  float dTop = max(0.0, dot(grad, lightDir));
  float dBot = max(0.0, dot(grad, -lightDir));

  float outerRim = exp(-inset * 0.95);
  float rimSpec = pow(dTop, 1.4) * 1.10 + pow(dBot, 1.75) * 0.68 + 0.20;
  lensCol += vec3(1.0) * outerRim * rimSpec * mix(0.95, 0.72, u_isDark) * u_lift;

  vec2 normRel = rel / max(u_lens.zw, vec2(1.0));
  float topSheen = smoothstep(0.05, -0.92, normRel.y) * smoothstep(1.0, 0.35, abs(normRel.x));
  lensCol += vec3(1.0) * pow(topSheen, 2.2) * mix(0.28, 0.16, u_isDark) * u_lift;

  float botCaustic = smoothstep(0.15, 0.94, normRel.y) * smoothstep(0.95, 0.25, abs(normRel.x));
  lensCol += vec3(1.0) * pow(botCaustic, 2.5) * mix(0.20, 0.12, u_isDark) * u_lift;

  float edgeStroke = smoothstep(1.1, 0.0, inset) * mix(0.10, 0.18, u_isDark) * u_lift;
  lensCol = mix(lensCol, vec3(1.0), edgeStroke * 0.5);

  float alpha = inside * smoothstep(0.0, 0.22, u_lift);
  outColor = vec4(mix(col, clamp(lensCol, 0.0, 1.0), alpha), 1.0);
}`;
