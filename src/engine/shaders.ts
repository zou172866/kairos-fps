/* ============================================================================
 * GLSL ES 3.00 — Borderlands 4 (Kairos) 3D FPS Comic-Ink Rendering Pipeline
 *   Pass 0: Procedural Kairos Comic Sky Dome (Ben-Day halftone + Vault moon)
 *   Pass 1: Smooth-normal Inverted-Hull Ink Silhouette Outline
 *   Pass 2: 3-Band Cel Shading + Screen-Space -45deg Cross-Hatching + Ben-Day + Rim
 *   Pass 3: Hard-Crease Interior Ink Panel Lines
 *   Pass 4: Additive Volumetric Loot Beams, Hex Energy Barrier & Diamond-Star Particles
 *
 * Invariant: EVERY smoothstep(lo, hi, x) strictly satisfies lo < hi.
 * ============================================================================ */

export const SKY_VERT = `#version 300 es
precision highp float;

out vec2 vNdc;

void main() {
  // Fullscreen triangle without vertex buffer
  vec2 pos = vec2(
    (gl_VertexID == 1) ? 3.0 : -1.0,
    (gl_VertexID == 2) ? 3.0 : -1.0
  );
  vNdc = pos;
  gl_Position = vec4(pos, 0.9999, 1.0);
}
`;

export const SKY_FRAG = `#version 300 es
precision highp float;

in vec2 vNdc;

uniform vec3 uCamForward;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uLightMode;
uniform float uLineworkStrength;
uniform float uTime;
uniform float uTimeWarp;
uniform float uArenaMode;

out vec4 fragColor;

void main() {
  vec3 dir = normalize(
    uCamForward +
    uCamRight * (vNdc.x * uAspect * uTanHalfFov) +
    uCamUp * (vNdc.y * uTanHalfFov)
  );

  float h = clamp(dir.y, -0.35, 1.0);
  float skyT = smoothstep(-0.04, 0.62, h);

  // BL4 Kairos Mocha dark twilight vs Light comic-paper sky palette (Plaza vs Crimson Citadel)
  float cit = clamp(uArenaMode, 0.0, 1.0);
  vec3 mochaHorizon = vec3(0.11, 0.16, 0.24);
  vec3 mochaZenith  = vec3(0.045, 0.058, 0.095);
  vec3 lightHorizon = vec3(0.84, 0.88, 0.93);
  vec3 lightZenith  = vec3(0.93, 0.95, 0.98);

  vec3 citMochaHorizon = vec3(0.28, 0.085, 0.09);
  vec3 citMochaZenith  = vec3(0.075, 0.032, 0.095);
  vec3 citLightHorizon = vec3(0.95, 0.83, 0.78);
  vec3 citLightZenith  = vec3(0.90, 0.84, 0.90);

  vec3 horizonCol = mix(
    mix(mochaHorizon, lightHorizon, uLightMode),
    mix(citMochaHorizon, citLightHorizon, uLightMode),
    cit
  );
  vec3 zenithCol = mix(
    mix(mochaZenith, lightZenith, uLightMode),
    mix(citMochaZenith, citLightZenith, uLightMode),
    cit
  );
  vec3 col = mix(horizonCol, zenithCol, skyT);

  // Warm Kairos amber horizon glow ribbon (intensified molten amber-crimson in Citadel)
  float glowBand = (1.0 - smoothstep(0.0, 0.22, abs(dir.y - 0.02)));
  vec3 plazaAmber = mix(vec3(0.32, 0.22, 0.05), vec3(1.0, 0.86, 0.56), uLightMode);
  vec3 citMolten  = mix(vec3(0.68, 0.16, 0.06), vec3(0.98, 0.62, 0.36), uLightMode);
  vec3 amberGlow  = mix(plazaAmber, citMolten, cit);
  col = mix(col, amberGlow, glowBand * mix(0.28, 0.20, uLightMode) * mix(1.0, 1.35, cit));

  vec3 inkCol = mix(vec3(0.025, 0.032, 0.05), vec3(0.071, 0.086, 0.118), uLightMode);

  // Plaza celestial body vs Citadel Crimson Solar Eclipse & Rift Nebula
  vec3 moonDir = normalize(vec3(0.38, 0.36, -0.85));
  float moonDot = dot(dir, moonDir);
  if (cit < 0.5) {
    // Stylized Kairos Twin-Moon silhouette in upper North-East sky
    float moonDisc = smoothstep(0.9808, 0.9818, moonDot);
    float moonRim  = smoothstep(0.9782, 0.9792, moonDot) * (1.0 - moonDisc);
    vec3 moonFill  = mix(vec3(0.98, 0.74, 0.14), vec3(0.96, 0.68, 0.05), uLightMode);
    col = mix(col, moonFill, moonDisc * 0.92);
    col = mix(col, inkCol, moonRim * 0.95);

    // Tilted glowing cyan Vault orbital arc sweeping across sky
    float arcCoord = abs(dir.y - 0.26 - dir.x * 0.22);
    float arcLine = (1.0 - smoothstep(0.004, 0.014, arcCoord)) * smoothstep(0.04, 0.28, dir.y);
    vec3 arcCol = mix(vec3(0.0, 0.82, 1.0), vec3(0.0, 0.49, 0.66), uLightMode);
    col = mix(col, arcCol, arcLine * (0.42 + 0.12 * sin(uTime * 2.2)));
  } else {
    // Crimson-Gold Rift Nebula ribbons sweeping across Orbital Citadel sky
    float nebCoord = dir.y * 3.8 + sin(dir.x * 4.5 + uTime * 0.24) * 0.35 + cos(dir.z * 3.6 - uTime * 0.18) * 0.28;
    float nebBand = smoothstep(0.18, 0.72, 0.5 + 0.5 * sin(nebCoord * 2.2)) * smoothstep(-0.02, 0.42, dir.y);
    vec3 nebCrimson = mix(vec3(0.54, 0.08, 0.16), vec3(0.86, 0.38, 0.32), uLightMode);
    vec3 nebGold    = mix(vec3(0.74, 0.36, 0.08), vec3(0.96, 0.72, 0.30), uLightMode);
    col = mix(col, mix(nebCrimson, nebGold, 0.38 + 0.35 * sin(dir.x * 3.0 + uTime * 0.4)), nebBand * mix(0.42, 0.26, uLightMode));

    // Giant Black-Core Crimson Solar Eclipse + Blazing Crimson-Gold Corona
    vec3 eclipseDir = normalize(vec3(0.16, 0.38, -0.91));
    float eclDot = dot(dir, eclipseDir);
    float eclAngle = atan(dir.y - eclipseDir.y, dir.x - eclipseDir.x);
    float flareMod = 0.004 * sin(eclAngle * 8.0 + uTime * 1.6) + 0.0025 * cos(eclAngle * 13.0 - uTime * 2.3);
    float eclCore   = smoothstep(0.9735, 0.9752, eclDot);
    float eclInkRim = smoothstep(0.9718, 0.9736, eclDot) * (1.0 - eclCore);
    float coronaIn  = smoothstep(0.961, 0.9732, eclDot + flareMod) * (1.0 - eclCore);
    float coronaOut = smoothstep(0.915, 0.968, eclDot + flareMod * 1.4) * (1.0 - eclCore);

    vec3 crimsonFlare = vec3(1.0, 0.18, 0.16);
    vec3 goldCorona   = vec3(1.0, 0.78, 0.16);
    vec3 voidBlack    = vec3(0.03, 0.015, 0.035);
    col = mix(col, crimsonFlare, coronaOut * mix(0.72, 0.48, uLightMode));
    col = mix(col, goldCorona, coronaIn * 0.96);
    col = mix(col, inkCol, eclInkRim * 0.92);
    col = mix(col, voidBlack, eclCore * 0.98);

    // Twin intersecting Crimson-Gold Orbital Conduit Arcs
    float arcA = abs(dir.y - 0.30 - dir.x * 0.25);
    float arcB = abs(dir.y - 0.22 + dir.x * 0.20);
    float lineA = (1.0 - smoothstep(0.004, 0.015, arcA)) * smoothstep(0.03, 0.26, dir.y);
    float lineB = (1.0 - smoothstep(0.003, 0.012, arcB)) * smoothstep(0.04, 0.28, dir.y);
    vec3 goldArcCol = mix(vec3(1.0, 0.72, 0.14), vec3(0.84, 0.48, 0.04), uLightMode);
    vec3 redArcCol  = mix(vec3(1.0, 0.22, 0.26), vec3(0.82, 0.14, 0.20), uLightMode);
    col = mix(col, goldArcCol, lineA * (0.52 + 0.14 * sin(uTime * 2.5)));
    col = mix(col, redArcCol, lineB * (0.44 + 0.12 * cos(uTime * 2.1)));
    moonDot = eclDot;
  }

  // VEX Phase Hunt temporal distortion palette + animated cyan-violet pulse rings
  if (uTimeWarp > 0.001) {
    float tw = clamp(uTimeWarp, 0.0, 1.0);
    vec3 warpHorizon = mix(vec3(0.05, 0.24, 0.36), vec3(0.56, 0.78, 0.94), uLightMode);
    vec3 warpZenith  = mix(vec3(0.12, 0.045, 0.26), vec3(0.70, 0.62, 0.94), uLightMode);
    vec3 warpSky = mix(warpHorizon, warpZenith, skyT);
    col = mix(col, warpSky, tw * mix(0.78, 0.62, uLightMode));

    float azim = atan(dir.z, dir.x);
    float radial = length(vec2(dir.x, dir.z));
    float domeWave = fract(radial * 3.2 - uTime * 0.62);
    float ringA = smoothstep(0.02, 0.10, domeWave) * (1.0 - smoothstep(0.10, 0.24, domeWave));
    float elevWave = fract((h + 0.35) * 4.0 - uTime * 0.45 + 0.07 * sin(azim * 6.0));
    float ringB = smoothstep(0.02, 0.08, elevWave) * (1.0 - smoothstep(0.08, 0.20, elevWave));
    float moonHalo = smoothstep(0.92, 0.98, moonDot);

    vec3 pulseCyan = vec3(0.0, 0.90, 1.0);
    vec3 pulseViolet = vec3(0.68, 0.32, 0.98);
    col = mix(col, pulseCyan, (ringA * 0.34 + moonHalo * 0.26) * tw * mix(1.0, 0.65, uLightMode));
    col = mix(col, pulseViolet, ringB * 0.26 * tw * mix(1.0, 0.6, uLightMode));
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const OUTLINE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 2) in vec3 aSmoothNormal;

uniform mat4 uModel;
uniform mat4 uViewProj;
uniform float uOutlineWidth;
uniform float uOutlineDistFactor;
uniform float uOutlineMinClamp;
uniform float uOutlineMaxClamp;

void main() {
  vec4 worldPos = uModel * vec4(aPosition, 1.0);
  vec3 worldSmoothN = normalize(mat3(uModel) * aSmoothNormal);
  vec4 clipPos = uViewProj * worldPos;

  float distScale = clamp(clipPos.w * uOutlineDistFactor, uOutlineMinClamp, uOutlineMaxClamp);
  vec4 extrudedWorld = vec4(worldPos.xyz + worldSmoothN * uOutlineWidth * distScale, 1.0);
  gl_Position = uViewProj * extrudedWorld;
}
`;

export const OUTLINE_FRAG = `#version 300 es
precision highp float;

uniform vec3 uInkColor;
out vec4 fragColor;

void main() {
  fragColor = vec4(uInkColor, 1.0);
}
`;

export const CEL_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 3) in vec3 aColor;
layout(location = 4) in float aEmissive;

uniform mat4 uModel;
uniform mat4 uViewProj;

out vec3 vWorldPos;
out vec3 vNormal;
out vec3 vColor;
out float vEmissive;

void main() {
  vec4 worldPos = uModel * vec4(aPosition, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(mat3(uModel) * aNormal);
  vColor = aColor;
  vEmissive = aEmissive;
  gl_Position = uViewProj * worldPos;
}
`;

export const CEL_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in vec3 vColor;
in float vEmissive;

uniform vec3 uLightDir;
uniform vec3 uCameraPos;
uniform vec3 uRimColor;
uniform vec3 uInkColor;
uniform float uLineworkStrength;
uniform float uFlashAmount;
uniform float uPulseTime;
uniform float uLightMode;

out vec4 fragColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(uCameraPos - vWorldPos);

  if (vEmissive > 0.5) {
    float pulse = 0.90 + 0.14 * sin(uPulseTime * 4.8 + vWorldPos.x * 2.5 + vWorldPos.z * 2.5);
    vec3 glow = vColor * (1.14 * pulse) + vec3(0.16) * uFlashAmount;
    fragColor = vec4(clamp(glow, 0.0, 1.0), 1.0);
    return;
  }

  float ndl = dot(N, L);
  float fillDot = dot(N, normalize(vec3(-0.65, 0.38, -0.55)));

  // 3-band Gearbox cel-shading quantization
  float celBand;
  if (ndl > 0.44) {
    celBand = 1.08;
  } else if (ndl > 0.02) {
    celBand = 0.82;
  } else {
    celBand = mix(0.48, 0.62, uLightMode);
  }

  vec3 baseCol = vColor * celBand;
  baseCol += vColor * max(fillDot, 0.0) * 0.11;

  // Stepped metallic bevel specular chip
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 32.0);
  if (spec > 0.42) {
    baseCol += vec3(0.22, 0.24, 0.28);
  }

  // Subtle single-direction -45deg Gearbox ink shading in deep shadow crevices only (zero grid moire)
  vec2 sc = gl_FragCoord.xy;
  float hatch = step(10.8, mod(sc.x + sc.y, 12.0));
  float deepShadow = 1.0 - smoothstep(-0.38, -0.10, ndl);
  baseCol = mix(baseCol, uInkColor, hatch * deepShadow * 0.24 * uLineworkStrength);

  // Stepped Fresnel rim light
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1);
  float rimStep = smoothstep(0.48, 0.62, fresnel);
  baseCol += uRimColor * rimStep * mix(0.52, 0.26, uLightMode);

  // Hit flash / muzzle illumination
  baseCol = mix(baseCol, vec3(1.0, 0.96, 0.86), clamp(uFlashAmount, 0.0, 0.85));

  fragColor = vec4(clamp(baseCol, 0.0, 1.0), 1.0);
}
`;

export const CREASE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;

uniform mat4 uModel;
uniform mat4 uViewProj;
uniform float uDepthBias;

void main() {
  vec4 clip = uViewProj * uModel * vec4(aPosition, 1.0);
  clip.z -= uDepthBias * clip.w;
  gl_Position = clip;
}
`;

export const CREASE_FRAG = `#version 300 es
precision highp float;

uniform vec3 uInkColor;
uniform float uAlpha;
out vec4 fragColor;

void main() {
  fragColor = vec4(uInkColor, uAlpha);
}
`;

export const BEAM_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec2 aUv;

uniform mat4 uModel;
uniform mat4 uViewProj;

out vec2 vUv;

void main() {
  vUv = aUv;
  gl_Position = uViewProj * uModel * vec4(aPosition, 1.0);
}
`;

export const BEAM_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;

uniform vec3 uColor;
uniform float uIntensity;
uniform float uTime;

out vec4 fragColor;

void main() {
  float centerDist = abs(vUv.x - 0.5) * 2.0;
  float core = 1.0 - smoothstep(0.0, 1.0, centerDist);
  float hotCore = 1.0 - smoothstep(0.0, 0.36, centerDist);
  float vertFade = (1.0 - smoothstep(0.14, 1.0, vUv.y)) * smoothstep(0.0, 0.06, vUv.y);
  float shimmer = 0.80 + 0.20 * sin(vUv.y * 28.0 - uTime * 9.5);
  vec3 col = mix(uColor, vec3(1.0, 0.99, 0.94), hotCore * 0.72);
  float alpha = (core * 0.62 + hotCore * 0.56) * vertFade * shimmer * uIntensity;
  fragColor = vec4(col * alpha, alpha);
}
`;

export const PARTICLE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aColor;
layout(location = 2) in float aSize;
layout(location = 3) in float aAlpha;

uniform mat4 uViewProj;
uniform float uDpr;

out vec3 vColor;
out float vAlpha;

void main() {
  vec4 clip = uViewProj * vec4(aPosition, 1.0);
  gl_Position = clip;
  gl_PointSize = clamp((aSize * 220.0 * uDpr) / max(clip.w, 0.35), 2.0, 88.0);
  vColor = aColor;
  vAlpha = aAlpha;
}
`;

export const PARTICLE_FRAG = `#version 300 es
precision highp float;

in vec3 vColor;
in float vAlpha;

out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  if (d > 0.5) discard;
  float star = max(abs(p.x) + abs(p.y), d * 1.15);
  float mask = 1.0 - smoothstep(0.12, 0.55, star);
  fragColor = vec4(vColor * (1.28 * mask) * vAlpha, mask * vAlpha);
}
`;

export const SHIELD_WALL_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec2 aUv;

uniform mat4 uModel;
uniform mat4 uViewProj;

out vec2 vUv;
out vec3 vWorldPos;

void main() {
  vUv = aUv;
  vec4 worldPos = uModel * vec4(aPosition, 1.0);
  vWorldPos = worldPos.xyz;
  gl_Position = uViewProj * worldPos;
}
`;

export const SHIELD_WALL_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in vec3 vWorldPos;

uniform vec3 uColor;
uniform float uAlpha;
uniform float uTime;
uniform float uFlash;

out vec4 fragColor;

vec3 hexLattice(vec2 p) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 h = s * 0.5;
  vec2 a = mod(p, s) - h;
  vec2 b = mod(p - h, s) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 ag = abs(gv);
  float d = max(dot(ag, normalize(s)), ag.x);
  vec2 id = p - gv;
  return vec3(0.5 - d, id.x, id.y);
}

void main() {
  // Regular metric hexagons across the 4.8m x 2.8m Kairos Aegis barrier quad
  vec2 hexUv = vec2(vUv.x * 4.8, vUv.y * 2.8) * 2.55;
  vec3 hx = hexLattice(hexUv);
  float edgeDist = hx.x;

  float cellHash = fract(sin(dot(hx.yz, vec2(127.1, 311.7))) * 43758.5453);
  float cellPulse = 0.5 + 0.5 * sin(uTime * 3.6 + cellHash * 6.2831);

  float hexEdge = 1.0 - smoothstep(0.02, 0.085, edgeDist);
  float hexCore = 1.0 - smoothstep(0.005, 0.032, edgeDist);

  // Scrolling vertical energy scanlines + ascending barrier surge wave
  float scanWave = 0.5 + 0.5 * sin(vUv.y * 56.0 - uTime * 8.4);
  float scanLine = smoothstep(0.45, 0.94, scanWave);
  float riseSweep = fract(vUv.y * 1.35 - uTime * 0.65);
  float sweepBand = smoothstep(0.0, 0.14, riseSweep) * (1.0 - smoothstep(0.14, 0.36, riseSweep));

  // Metric perimeter golden-cyan rim glow
  float borderDist = min(min(vUv.x, 1.0 - vUv.x) * 4.8, min(vUv.y, 1.0 - vUv.y) * 2.8);
  float rimGlow = 1.0 - smoothstep(0.03, 0.36, borderDist);
  float rimHot = 1.0 - smoothstep(0.01, 0.08, borderDist);

  float flash = clamp(uFlash, 0.0, 1.0);
  vec3 cyanCol = vec3(0.0, 0.90, 1.0);
  vec3 hotGold = vec3(1.0, 0.96, 0.78);

  vec3 col = mix(uColor, cyanCol, 0.26 + hexEdge * 0.36 + sweepBand * 0.28);
  col = mix(col, hotGold, clamp(hexCore * 0.42 + rimHot * 0.76 + flash * 0.72, 0.0, 1.0));

  float energy =
    0.14 +
    cellPulse * 0.07 +
    hexEdge * 0.48 +
    hexCore * 0.22 +
    scanLine * 0.10 +
    sweepBand * 0.24 +
    rimGlow * 0.46 +
    rimHot * 0.36 +
    flash * 0.52;
  float alpha = clamp(energy * uAlpha, 0.0, 0.95);
  fragColor = vec4(col * alpha, alpha);
}
`;

/** Exported shader list for automated static smoothstep(lo < hi) audit */
export const ALL_SHADERS: ReadonlyArray<{ name: string; source: string }> = [
  { name: 'SKY_VERT', source: SKY_VERT },
  { name: 'SKY_FRAG', source: SKY_FRAG },
  { name: 'OUTLINE_VERT', source: OUTLINE_VERT },
  { name: 'OUTLINE_FRAG', source: OUTLINE_FRAG },
  { name: 'CEL_VERT', source: CEL_VERT },
  { name: 'CEL_FRAG', source: CEL_FRAG },
  { name: 'CREASE_VERT', source: CREASE_VERT },
  { name: 'CREASE_FRAG', source: CREASE_FRAG },
  { name: 'BEAM_VERT', source: BEAM_VERT },
  { name: 'BEAM_FRAG', source: BEAM_FRAG },
  { name: 'PARTICLE_VERT', source: PARTICLE_VERT },
  { name: 'PARTICLE_FRAG', source: PARTICLE_FRAG },
  { name: 'SHIELD_WALL_VERT', source: SHIELD_WALL_VERT },
  { name: 'SHIELD_WALL_FRAG', source: SHIELD_WALL_FRAG },
];
