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
uniform float uImpactFrame;
uniform vec3 uSkyTint;

out vec4 fragColor;

void main() {
  vec3 dir = normalize(
    uCamForward +
    uCamRight * (vNdc.x * uAspect * uTanHalfFov) +
    uCamUp * (vNdc.y * uTanHalfFov)
  );

  float h = clamp(dir.y, -0.35, 1.0);
  float skyT = smoothstep(-0.04, 0.62, h);

  // BL4 Kairos Mocha dark twilight vs Light comic-paper sky palette (Plaza vs Sky Islands vs Crimson Citadel)
  float cit = smoothstep(0.65, 1.0, uArenaMode);
  float skyIs = smoothstep(0.15, 0.50, uArenaMode) * (1.0 - cit);
  vec3 mochaHorizon = mix(vec3(0.11, 0.16, 0.24), vec3(0.24, 0.14, 0.30), skyIs);
  vec3 mochaZenith  = mix(vec3(0.045, 0.058, 0.095), vec3(0.075, 0.048, 0.155), skyIs);
  vec3 lightHorizon = mix(vec3(0.84, 0.88, 0.93), vec3(0.90, 0.84, 0.93), skyIs);
  vec3 lightZenith  = mix(vec3(0.93, 0.95, 0.98), vec3(0.86, 0.84, 0.96), skyIs);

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

  // Warm Kairos amber horizon glow ribbon (rose-gold in Sky Islands, molten amber-crimson in Citadel)
  float glowBand = (1.0 - smoothstep(0.0, 0.22, abs(dir.y - 0.02)));
  vec3 plazaAmber = mix(vec3(0.32, 0.22, 0.05), vec3(1.0, 0.86, 0.56), uLightMode);
  vec3 skyRoseGold = mix(vec3(0.56, 0.24, 0.42), vec3(0.98, 0.72, 0.76), uLightMode);
  vec3 baseAmber = mix(plazaAmber, skyRoseGold, skyIs);
  vec3 citMolten  = mix(vec3(0.68, 0.16, 0.06), vec3(0.98, 0.62, 0.36), uLightMode);
  vec3 amberGlow  = mix(baseAmber, citMolten, cit);
  col = mix(col, amberGlow, glowBand * mix(0.28, 0.20, uLightMode) * mix(1.0, 1.35, cit));

  vec3 inkCol = mix(vec3(0.025, 0.032, 0.05), vec3(0.071, 0.086, 0.118), uLightMode);
  vec3 skyTintSafe = dot(uSkyTint, uSkyTint) > 0.01 ? uSkyTint : vec3(1.0);
  vec3 modeTint = skyTintSafe * 0.5 + 0.5;

  // Plaza celestial body vs Citadel Crimson Solar Eclipse & Rift Nebula
  vec3 moonDir = normalize(vec3(0.46, 0.36, -0.81));
  float moonDot = dot(dir, moonDir);
  if (cit < 0.5) {
    // V12.3 Sculpted Twin-Moon silhouette: shrunk primary (3.5deg) & companion (1.6deg) with hard 2-tone cel terminator
    float moonDisc = smoothstep(0.99805, 0.99825, moonDot);
    float moonRim  = smoothstep(0.99768, 0.99792, moonDot) * (1.0 - moonDisc);
    float moonLit  = step(0.99812, dot(dir, normalize(moonDir + vec3(-0.024, -0.014, 0.0))));
    vec3 moonBase  = mix(vec3(0.91, 0.85, 0.70), vec3(0.95, 0.89, 0.75), uLightMode) * 0.88 * modeTint;
    vec3 moonFill  = mix(moonBase * 0.64, moonBase, moonLit);

    vec3 moon2Dir   = normalize(vec3(0.35, 0.43, -0.83));
    float moon2Dot  = dot(dir, moon2Dir);
    float moon2Disc = smoothstep(0.99956, 0.99966, moon2Dot);
    float moon2Rim  = smoothstep(0.99940, 0.99952, moon2Dot) * (1.0 - moon2Disc);
    float moon2Lit  = step(0.99960, dot(dir, normalize(moon2Dir + vec3(-0.011, -0.007, 0.0))));
    vec3 moon2Base  = mix(vec3(0.64, 0.72, 0.82), vec3(0.76, 0.82, 0.88), uLightMode) * modeTint;
    vec3 moon2Fill  = mix(moon2Base * 0.66, moon2Base, moon2Lit);

    // Tilted atmospheric sky-cyan Vault orbital arc masked cleanly behind BOTH moons (zero green-mud overlap)
    float arcCoord = abs(dir.y - 0.26 - dir.x * 0.22);
    float arcLine = (1.0 - smoothstep(0.004, 0.014, arcCoord)) * smoothstep(0.04, 0.28, dir.y);
    float arcOcclude = (1.0 - smoothstep(0.99725, 0.99785, moonDot)) * (1.0 - smoothstep(0.99915, 0.99948, moon2Dot));
    arcLine *= arcOcclude;
    vec3 arcCol = mix(vec3(0.24, 0.72, 0.84), vec3(0.16, 0.50, 0.64), uLightMode) * modeTint;
    col = mix(col, arcCol, arcLine * (0.34 + 0.06 * sin(uTime * 1.8)));

    float rimMix = mix(0.90, 0.55, uLightMode);
    col = mix(col, moonFill, moonDisc * 0.95);
    col = mix(col, inkCol, moonRim * rimMix);
    col = mix(col, moon2Fill, moon2Disc * 0.93);
    col = mix(col, inkCol, moon2Rim * rimMix);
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

  if (uImpactFrame > 0.01) {
    col = mix(col, vec3(0.95, 0.933, 0.902), clamp(uImpactFrame, 0.0, 1.0));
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
uniform float uImpactFrame;

out float vDist;

void main() {
  vec4 worldPos = uModel * vec4(aPosition, 1.0);
  vec3 worldSmoothN = normalize(mat3(uModel) * aSmoothNormal);
  vec4 clipPos = uViewProj * worldPos;

  float distScale = clamp(clipPos.w * uOutlineDistFactor, uOutlineMinClamp, uOutlineMaxClamp);
  float widthBoost = 1.0 + 0.5 * clamp(uImpactFrame, 0.0, 1.0);
  vec4 extrudedWorld = vec4(worldPos.xyz + worldSmoothN * uOutlineWidth * widthBoost * distScale, 1.0);
  gl_Position = uViewProj * extrudedWorld;
  vDist = gl_Position.w;
}
`;

export const OUTLINE_FRAG = `#version 300 es
precision highp float;

in float vDist;

uniform vec3 uInkColor;
uniform vec3 uFogColor;
uniform vec3 uFogParams;
uniform float uFogScale;
uniform float uImpactFrame;

out vec4 fragColor;

void main() {
  float fogF = smoothstep(uFogParams.x, uFogParams.y, vDist) * uFogParams.z * uFogScale;
  vec3 col = mix(uInkColor, uFogColor, min(0.85, fogF * 1.15));
  col = mix(col, vec3(0.015, 0.015, 0.025), clamp(uImpactFrame, 0.0, 1.0));
  fragColor = vec4(col, 1.0);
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
out float vDist;

void main() {
  vec4 worldPos = uModel * vec4(aPosition, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(mat3(uModel) * aNormal);
  vColor = aColor;
  vEmissive = aEmissive;
  vec4 clipPos = uViewProj * worldPos;
  vDist = clipPos.w;
  gl_Position = clipPos;
}
`;

export const CEL_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vNormal;
in vec3 vColor;
in float vEmissive;
in float vDist;

uniform vec3 uLightDir;
uniform vec3 uCameraPos;
uniform vec3 uRimColor;
uniform vec3 uInkColor;
uniform float uLineworkStrength;
uniform float uFlashAmount;
uniform float uPulseTime;
uniform float uLightMode;
uniform vec3 uFogColor;
uniform vec3 uFogParams;
uniform float uFogScale;
uniform vec2 uEmissiveCtrl;
uniform float uViewmodel;
uniform vec3 uCamUp;
uniform float uIsFloor;
uniform vec2 uHatchOffset;
uniform vec3 uGradeTint;
uniform float uImpactFrame;
uniform float uImpactBlack;
uniform vec2 uVmSpin;
// V13.5 Real-time weapon tactical flashlight & strobe dynamic GPU spotlight
uniform vec3 uSpotOrigin;
uniform vec3 uSpotDir;
uniform vec4 uSpotParams;
uniform vec3 uSpotColor;

out vec4 fragColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(uCameraPos - vWorldPos);
  float fogF = smoothstep(uFogParams.x, uFogParams.y, vDist) * uFogParams.z * uFogScale;

  // Hoist floor-grid derivatives into uniform control flow BEFORE per-fragment early return (WebGL2/ANGLE/Metal safe)
  vec2 floorP4 = vec2(0.0);
  vec2 floorFw4 = vec2(1.0);
  vec2 floorP1 = vec2(0.0);
  vec2 floorFw1 = vec2(1.0);
  if (uIsFloor > 0.5) {
    floorP4 = vWorldPos.xz * 0.25;
    floorFw4 = max(fwidth(floorP4), vec2(0.0005));
    floorP1 = vWorldPos.xz;
    floorFw1 = max(fwidth(floorP1), vec2(0.0005));
  }

  if (vEmissive > 0.5) {
    float pulse = 1.0 - uEmissiveCtrl.y * 0.5 + uEmissiveCtrl.y * sin(uPulseTime * 3.8 + vWorldPos.x * 2.0 + vWorldPos.z * 2.0);
    vec3 glow = vColor * (uEmissiveCtrl.x * pulse) + vec3(0.16) * uFlashAmount;
    glow = mix(glow, uFogColor, fogF * 0.45);
    glow *= uGradeTint;
    if (uImpactFrame > 0.01 && uViewmodel < 0.5) {
      vec3 impCol = uImpactBlack > 0.5 ? vec3(0.03, 0.03, 0.05) : vec3(0.95, 0.933, 0.902);
      glow = mix(glow, impCol, clamp(uImpactFrame, 0.0, 1.0));
    }
    fragColor = vec4(clamp(glow, 0.0, 1.0), 1.0);
    return;
  }

  float ndl = dot(N, L);
  float fillDot = dot(N, normalize(vec3(-0.65, 0.38, -0.55)));

  // 3-band Gearbox cel-shading quantization (+ ViewModel dark-floor separation lift)
  // ViewModel: same 0.62/0.82/1.08 levels, but band edges soften by the CPU-fed per-frame spin step
  // (uVmSpin.y) so oblique bevel/guard facets cross thresholds over several frames instead of strobing.
  float darkB = mix(0.48, 0.62, uLightMode);
  float celBand;
  if (uViewmodel > 0.5) {
    float bandK = max(uVmSpin.y, 0.001);
    float bMid = smoothstep(0.02 - bandK, 0.02 + bandK, ndl);
    float bHi = smoothstep(0.44 - bandK, 0.44 + bandK, ndl);
    celBand = mix(mix(max(darkB, 0.62), 0.82, bMid), 1.08, bHi);
  } else if (ndl > 0.44) {
    celBand = 1.08;
  } else if (ndl > 0.02) {
    celBand = 0.82;
  } else {
    celBand = darkB;
  }

  vec3 baseCol = vColor * celBand;
  baseCol += vColor * max(fillDot, 0.0) * 0.11;

  // ViewModel top-plane key lift for crisp weapon/blade silhouette separation
  baseCol += vColor * smoothstep(0.55, 0.65, dot(N, uCamUp)) * 0.22 * uViewmodel;

  // Stepped metallic bevel specular chip
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 32.0);
  float specK = max(uVmSpin.y * 0.5 * uViewmodel, 0.001);
  baseCol += vec3(0.22, 0.24, 0.28) * smoothstep(0.42 - specK, 0.42 + specK, spec);

  // Anti-aliased procedural 4m major + near-field 1m minor floor grid (arena architecture only)
  if (uIsFloor > 0.5) {
    float upMask = smoothstep(0.75, 0.90, N.y);
    vec2 g4 = abs(fract(floorP4 - 0.5) - 0.5) / floorFw4;
    float majorFade = 1.0 - smoothstep(0.22, 0.48, max(floorFw4.x, floorFw4.y));
    float majorLine = (1.0 - min(min(g4.x, g4.y), 1.0)) * upMask * majorFade * (1.0 - fogF);

    vec2 g1 = abs(fract(floorP1 - 0.5) - 0.5) / floorFw1;
    float nearMask = 1.0 - smoothstep(10.0, 26.0, vDist);
    float minorFade = 1.0 - smoothstep(0.22, 0.48, max(floorFw1.x, floorFw1.y));
    float minorLine = (1.0 - min(min(g1.x, g1.y), 1.0)) * upMask * nearMask * minorFade * (1.0 - fogF);

    float gridMix = clamp(majorLine * 0.22 + minorLine * 0.08, 0.0, 0.28) * mix(1.0, 0.58, uLightMode);
    baseCol = mix(baseCol, uInkColor, gridMix);
  }

  // V13.5 Dynamic GPU tactical flashlight / strobe spotlight illumination (world geometry only)
  float spotBeam = 0.0;
  float spotSpec = 0.0;
  if (uViewmodel < 0.5 && uSpotParams.x > 0.001) {
    vec3 toFrag = vWorldPos - uSpotOrigin;
    float sDist = length(toFrag);
    if (sDist < uSpotParams.y) {
      vec3 sDir = toFrag / max(sDist, 0.0001);
      float cosAng = dot(sDir, normalize(uSpotDir));
      float outerCone = smoothstep(uSpotParams.z, uSpotParams.w, cosAng);
      if (outerCone > 0.001) {
        float hotEdge0 = mix(uSpotParams.z, uSpotParams.w, 0.52);
        float hotEdge1 = min(0.9994, uSpotParams.w + 0.042);
        float hotT = clamp((cosAng - hotEdge0) / max(0.0001, hotEdge1 - hotEdge0), 0.0, 1.0);
        float hotCone = hotT * hotT * (3.0 - 2.0 * hotT);
        float dNorm = clamp(sDist / max(uSpotParams.y, 1.0), 0.0, 1.0);
        float att = (1.0 - dNorm) * (1.0 - dNorm) / (1.0 + 0.028 * sDist);
        float facing = max(dot(N, -sDir), 0.24);
        spotBeam = (outerCone * 0.6 + hotCone * 0.72) * att * facing * uSpotParams.x;
        vec3 sH = normalize(-sDir + V);
        spotSpec = smoothstep(0.32, 0.52, pow(max(dot(N, sH), 0.0), 24.0)) * spotBeam;
      }
    }
  }

  // Subtle single-direction -45deg Gearbox ink shading in deep shadow crevices (lifted inside flashlight cone)
  vec2 sc = gl_FragCoord.xy + uHatchOffset;
  float hatch = step(10.8, mod(sc.x + sc.y, 12.0));
  float deepShadow = (1.0 - smoothstep(-0.38, -0.10, ndl)) * (1.0 - clamp(spotBeam * 1.5, 0.0, 0.92));
  float hatchGate = 1.0 - uViewmodel * clamp(uVmSpin.x, 0.0, 1.0);
  baseCol = mix(baseCol, uInkColor, hatch * deepShadow * 0.24 * uLineworkStrength * hatchGate);

  // Apply dynamic flashlight diffuse lift + crisp hotspot specular
  if (spotBeam > 0.001) {
    float spotThemeGain = mix(1.08, 0.42, uLightMode);
    baseCol += (vColor * 0.88 + vec3(0.2)) * uSpotColor * spotBeam * spotThemeGain;
    baseCol += uSpotColor * spotSpec * mix(0.34, 0.16, uLightMode);
  }

  // Stepped Fresnel rim light (damped on flat floor planes to avoid grazing-angle neon glare)
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1);
  float rimStep = smoothstep(0.48, 0.62, fresnel);
  float floorRimDamp = 1.0 - uIsFloor * smoothstep(0.75, 0.90, N.y) * 0.88;
  baseCol += uRimColor * rimStep * mix(0.52, 0.26, uLightMode) * floorRimDamp;

  // Hit flash / muzzle illumination
  baseCol = mix(baseCol, vec3(1.0, 0.96, 0.86), clamp(uFlashAmount, 0.0, 0.85));

  // Atmospheric distance fog (flashlight cuts cleanly through near dark haze)
  float effFogF = fogF * (1.0 - clamp(spotBeam * 0.55, 0.0, 0.55));
  baseCol = mix(baseCol, uFogColor, effFogF);

  // Per-mode subtle comic color grading (always 1.0 on ViewModel)
  baseCol *= uGradeTint;

  // Light-theme architectural highlight ceiling (prevents bright walls blowing out to chalky lavender)
  if (uLightMode > 0.5 && uViewmodel < 0.5) {
    baseCol = min(baseCol, vec3(0.86 + clamp(spotBeam * 0.14, 0.0, 0.12)));
  }

  // Kill Impact Frame (<= 16ms): world flashes paper-white #F2EEE6, victim snaps silhouette-black; ViewModel excluded
  if (uImpactFrame > 0.01 && uViewmodel < 0.5) {
    vec3 impCol = uImpactBlack > 0.5 ? vec3(0.03, 0.03, 0.05) : vec3(0.95, 0.933, 0.902);
    baseCol = mix(baseCol, impCol, clamp(uImpactFrame, 0.0, 1.0));
  }

  fragColor = vec4(clamp(baseCol, 0.0, 1.0), 1.0);
}
`;

export const CREASE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;

uniform mat4 uModel;
uniform mat4 uViewProj;
uniform float uDepthBias;

out float vDist;

void main() {
  vec4 clip = uViewProj * uModel * vec4(aPosition, 1.0);
  vDist = clip.w;
  clip.z -= uDepthBias * clip.w;
  gl_Position = clip;
}
`;

export const CREASE_FRAG = `#version 300 es
precision highp float;

in float vDist;

uniform vec3 uInkColor;
uniform float uAlpha;
uniform vec3 uFogColor;
uniform vec3 uFogParams;
uniform float uFogScale;

out vec4 fragColor;

void main() {
  float fogF = smoothstep(uFogParams.x, uFogParams.y, vDist) * uFogParams.z * uFogScale;
  vec3 col = mix(uInkColor, uFogColor, min(0.85, fogF * 1.1));
  float distFade = 1.0 - smoothstep(24.0, 62.0, vDist) * clamp(uFogScale, 0.0, 1.0);
  fragColor = vec4(col, uAlpha * distFade);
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

export const SHADOW_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;

uniform mat4 uModel;
uniform mat4 uViewProj;

out vec2 vLocal;

void main() {
  vLocal = aPos;
  vec4 worldPos = uModel * vec4(aPos.x, 0.0, aPos.y, 1.0);
  gl_Position = uViewProj * worldPos;
}
`;

export const SHADOW_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;

uniform vec3 uColor;
uniform float uAlpha;

out vec4 fragColor;

void main() {
  float d = length(vLocal);
  if (d > 1.0) discard;
  float falloff = 1.0 - smoothstep(0.25, 1.0, d);
  fragColor = vec4(uColor, falloff * uAlpha);
}
`;

export const SMEAR_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec2 aUv;

uniform mat4 uViewProj;

out vec2 vUv;

void main() {
  vUv = aUv;
  gl_Position = uViewProj * vec4(aPosition, 1.0);
}
`;

export const SMEAR_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;

uniform vec3 uColor;
uniform float uIntensity;

out vec4 fragColor;

void main() {
  // V12.3 True hard-cut 2-band comic smear ribbon + baked 3-4px outer tip ink edge (zero ANGLE 1px line fallback!)
  float coreBand = step(0.55, vUv.x);
  float inkEdge  = step(0.942, vUv.x);
  float tailCut  = 1.0 - step(0.84, vUv.y);
  float alpha    = mix(0.62, 0.92, coreBand) * tailCut * uIntensity;
  if (alpha < 0.05) discard;
  vec3 col = mix(uColor, mix(uColor, vec3(1.0), 0.42), coreBand);
  col = mix(col, vec3(0.035, 0.043, 0.071), inkEdge);
  fragColor = vec4(clamp(col, 0.0, 1.0), clamp(max(alpha, inkEdge * tailCut * uIntensity * 0.96), 0.0, 0.96));
}
`;

export const LAVA_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;

uniform mat4 uModel;
uniform mat4 uViewProj;

out vec2 vWorldXZ;

void main() {
  vec4 wp = uModel * vec4(aPos.x, 0.0, aPos.y, 1.0);
  vWorldXZ = wp.xz;
  gl_Position = uViewProj * wp;
}
`;

export const LAVA_FRAG = `#version 300 es
precision highp float;

in vec2 vWorldXZ;

uniform float uTime;
uniform float uLightMode;

out vec4 fragColor;

void main() {
  vec2 p = vWorldXZ * 0.24;
  float w1 = sin(p.x * 2.1 + uTime * 1.8) * cos(p.y * 1.9 - uTime * 1.4);
  float w2 = sin((p.x + p.y) * 3.1 - uTime * 2.4) * 0.5;
  float cell = 0.5 + 0.5 * (w1 * 0.65 + w2 * 0.7);

  float hotBand = smoothstep(0.42, 0.78, cell);
  float coreCrack = smoothstep(0.76, 0.94, cell);
  float gridX = abs(fract(vWorldXZ.x * 0.25) - 0.5);
  float gridZ = abs(fract(vWorldXZ.y * 0.25) - 0.5);
  float inkLine = 1.0 - smoothstep(0.02, 0.06, min(gridX, gridZ));

  vec3 crustCol = mix(vec3(0.20, 0.05, 0.05), vec3(0.32, 0.09, 0.07), uLightMode);
  vec3 magmaCol = vec3(0.98, 0.34, 0.08);
  vec3 coreCol  = vec3(1.00, 0.86, 0.28);

  vec3 col = mix(crustCol, magmaCol, hotBand);
  col = mix(col, coreCol, coreCrack);
  col = mix(col, vec3(0.04, 0.02, 0.03), inkLine * 0.35);

  fragColor = vec4(col, 0.92);
}
`;

/**
 * V13.3 P1 resolution decoupling: full-screen triangle (gl_VertexID, zero attributes) that bilinearly upsamples
 * the low-res world colour texture onto the native-resolution default framebuffer before the ViewModel pass.
 */
export const UPSCALE_VERT = `#version 300 es
precision highp float;

out vec2 vUv;

void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const UPSCALE_FRAG = `#version 300 es
precision mediump float;

in vec2 vUv;
uniform sampler2D uWorldTex;

out vec4 fragColor;

void main() {
  fragColor = vec4(texture(uWorldTex, vUv).rgb, 1.0);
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
  { name: 'SHADOW_VERT', source: SHADOW_VERT },
  { name: 'SHADOW_FRAG', source: SHADOW_FRAG },
  { name: 'SMEAR_VERT', source: SMEAR_VERT },
  { name: 'SMEAR_FRAG', source: SMEAR_FRAG },
  { name: 'LAVA_VERT', source: LAVA_VERT },
  { name: 'LAVA_FRAG', source: LAVA_FRAG },
  { name: 'UPSCALE_VERT', source: UPSCALE_VERT },
  { name: 'UPSCALE_FRAG', source: UPSCALE_FRAG },
];
