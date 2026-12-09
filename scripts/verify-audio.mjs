import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function loadModule(relPath) {
  const outPath = path.join(os.tmpdir(), `kairos-audio-verify-${path.basename(relPath, '.ts')}.mjs`);
  await esbuild.build({
    entryPoints: [path.join(rootDir, relPath)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    outfile: outPath,
  });
  return import(`${pathToFileURL(outPath).href}?t=${Date.now()}`);
}

function createAudioParam(init = 0) {
  const events = [];
  return {
    value: init,
    events,
    setValueAtTime(v, t) {
      assert(Number.isFinite(v) && Number.isFinite(t), `Invalid setValueAtTime(${v}, ${t})`);
      this.value = v;
      events.push(['set', v, t]);
    },
    linearRampToValueAtTime(v, t) {
      assert(Number.isFinite(v) && Number.isFinite(t), `Invalid linearRamp(${v}, ${t})`);
      this.value = v;
      events.push(['lin', v, t]);
    },
    exponentialRampToValueAtTime(v, t) {
      assert(Number.isFinite(v) && v > 0 && Number.isFinite(t), `Invalid expRamp(${v}, ${t})`);
      this.value = v;
      events.push(['exp', v, t]);
    },
    setTargetAtTime(v, t, tc) {
      assert(Number.isFinite(v) && Number.isFinite(t) && tc > 0, `Invalid setTarget(${v}, ${t}, ${tc})`);
      this.value = v;
      events.push(['tgt', v, t, tc]);
    },
    cancelScheduledValues(t) {
      assert(Number.isFinite(t), `Invalid cancelScheduledValues(${t})`);
      events.push(['cancel', t]);
    },
  };
}

function makeMockAudioContext({ full = true, decodeMode = 'ok' } = {}) {
  let decodeCalls = 0;
  const startedSources = [];
  const startedOscs = [];
  const connectNode = (obj) => {
    obj.connect = (dest) => dest;
    obj.disconnect = () => {};
    return obj;
  };
  class MockAudioContext {
    constructor() {
      this.sampleRate = 48000;
      this.currentTime = 1.0;
      this.state = 'running';
      this.destination = connectNode({ kind: 'destination' });
    }
    resume() { return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    createGain() { return connectNode({ kind: 'gain', gain: createAudioParam(1) }); }
    createBiquadFilter() {
      return connectNode({
        kind: 'filter',
        type: 'lowpass',
        frequency: createAudioParam(1000),
        Q: createAudioParam(1),
        gain: createAudioParam(0),
      });
    }
    createWaveShaper() { return connectNode({ kind: 'shaper', curve: null, oversample: 'none' }); }
    createBuffer(channels, length, sr) {
      const chs = Array.from({ length: channels }, () => new Float32Array(length));
      return { numberOfChannels: channels, length, sampleRate: sr, getChannelData: (i) => chs[i] };
    }
    createOscillator() {
      const osc = connectNode({
        kind: 'osc',
        type: 'sine',
        frequency: createAudioParam(440),
        detune: createAudioParam(0),
        start(t) { assert(Number.isFinite(t)); startedOscs.push(osc); },
        stop(t) { assert(Number.isFinite(t)); },
      });
      return osc;
    }
    createBufferSource() {
      const src = connectNode({
        kind: 'source',
        buffer: null,
        playbackRate: createAudioParam(1),
        onended: null,
        start(t) { assert(Number.isFinite(t)); startedSources.push(src); },
        stop(t) { assert(Number.isFinite(t)); },
      });
      return src;
    }
  }
  if (full) {
    MockAudioContext.prototype.createDynamicsCompressor = function () {
      return connectNode({
        kind: 'comp',
        threshold: createAudioParam(-24),
        knee: createAudioParam(30),
        ratio: createAudioParam(12),
        attack: createAudioParam(0.003),
        release: createAudioParam(0.25),
      });
    };
    MockAudioContext.prototype.createConvolver = function () {
      return connectNode({ kind: 'convolver', buffer: null });
    };
    MockAudioContext.prototype.decodeAudioData = function (_buf, onOk, onErr) {
      decodeCalls++;
      if (decodeMode === 'ok') {
        const fake = this.createBuffer(1, 24000, 48000);
        if (onOk) onOk(fake);
        return Promise.resolve(fake);
      }
      if (onErr) onErr(new Error('decode failed'));
      return Promise.resolve(null);
    };
  }
  return {
    MockAudioContext,
    getDecodeCalls: () => decodeCalls,
    startedSources,
    startedOscs,
  };
}

async function main() {
  const { GUN_CC0_SFX_BASE64 } = await loadModule('src/game/gunSfxCc0.ts');
  const { KNIFE_CC0_SFX_BASE64, KNIFE_CC0_SFX_KEYS } = await loadModule('src/game/knifeSfxCc0.ts');
  const { TACTICAL_CC0_SFX_BASE64, TACTICAL_CC0_SFX_KEYS } = await loadModule('src/game/tacticalSfxCc0.ts');
  const { FpsSoundSynth } = await loadModule('src/game/soundSynth.ts');

  // 1. Verify all 8 embedded CC0 gun MP3 assets + all 9 embedded CC0 knife foley MP3 assets
  const expectedKeys = ['carbine', 'twin', 'scatter', 'rail', 'sidearm', 'seeker', 'reloadRifle', 'reloadPistol'];
  const b64Re = /^[A-Za-z0-9+/=]+$/;
  for (const k of expectedKeys) {
    const b64 = GUN_CC0_SFX_BASE64[k];
    assert(typeof b64 === 'string' && b64.length > 3000 && b64Re.test(b64), `Invalid base64 for ${k}`);
    assert(b64.startsWith('SUQz'), `${k} does not start with ID3 MP3 header`);
  }
  assert.equal(KNIFE_CC0_SFX_KEYS.length, 9, `Expected 9 CC0 knife keys, got ${KNIFE_CC0_SFX_KEYS.length}`);
  for (const k of KNIFE_CC0_SFX_KEYS) {
    const b64 = KNIFE_CC0_SFX_BASE64[k];
    assert(typeof b64 === 'string' && b64.length > 1000 && b64Re.test(b64), `Invalid knife base64 for ${k}`);
    assert(b64.startsWith('SUQz'), `Knife ${k} does not start with ID3 MP3 header`);
  }
  assert.equal(TACTICAL_CC0_SFX_KEYS.length, 7, `Expected 7 CC0 tactical keys, got ${TACTICAL_CC0_SFX_KEYS.length}`);
  for (const k of TACTICAL_CC0_SFX_KEYS) {
    const b64 = TACTICAL_CC0_SFX_BASE64[k];
    assert(typeof b64 === 'string' && b64.length > 1000 && b64Re.test(b64), `Invalid tactical base64 for ${k}`);
    assert(b64.startsWith('SUQz'), `Tactical ${k} does not start with ID3 MP3 header`);
  }
  console.log(
    `PASS 1: All ${expectedKeys.length} CC0 gun/reload + ${KNIFE_CC0_SFX_KEYS.length} CC0 real knife + ${TACTICAL_CC0_SFX_KEYS.length} CC0 tactical C4/strobe MP3 assets have valid base64 + ID3 headers.`
  );

  // 2. Headless (no window) smoke test
  const headlessSynth = new FpsSoundSynth();
  for (const arch of ['carbine', 'twin', 'scatter', 'rail', 'sidearm', 'seeker']) {
    headlessSynth.playShoot(arch, 'shock');
  }
  headlessSynth.playReload();
  headlessSynth.playPerfectReload();
  headlessSynth.playReloadJam();
  headlessSynth.playPlayerHurt(true);
  headlessSynth.playPlayerHurt(false);
  headlessSynth.playExplosion();
  headlessSynth.dispose();
  console.log('PASS 2: Headless (no-window) FpsSoundSynth smoke test passed.');

  // 3. Full mock Web AudioContext test (both cached CC0 & fallback + zero raw square waves + bolt playbackRate cap)
  const fullEnv = makeMockAudioContext({ full: true, decodeMode: 'ok' });
  globalThis.window = { AudioContext: fullEnv.MockAudioContext };
  try {
    const synth = new FpsSoundSynth();
    synth.unlock();
    // Wait a microtask for sync-resolved decodeAudioData promises to populate buffers
    await new Promise((r) => setTimeout(r, 10));

    const archetypes = ['carbine', 'twin', 'scatter', 'rail', 'sidearm', 'seeker'];
    const elements = ['kinetic', 'shock', 'cryo', 'incendiary', 'corrosive'];
    for (const arch of archetypes) {
      for (const el of elements) {
        synth.playShoot(arch, el);
      }
    }
    synth.playReload();
    synth.playPerfectReload();
    synth.playReloadJam();
    synth.playHit(false, 'shield');
    synth.playHit(true, 'armor');
    synth.playHit(false, 'flesh');
    synth.playLayerBreak('shield');
    synth.playLayerBreak('armor');
    synth.playLayerBreak('flesh');
    synth.playPlayerHurt(true);
    synth.playPlayerHurt(false);
    synth.playExplosion();
    synth.playNova();
    synth.playSecondWind();
    synth.playTedioreThrow();
    synth.playKillStreak(5);
    synth.playSalvage();
    synth.playElementalReaction('melt');
    synth.playElementalReaction('overload');
    synth.playElementalReaction('shatter');
    synth.playAegisDeploy();
    synth.playRiftBladeStorm();
    synth.playSwordWave();
    synth.playStyleRankUp();
    synth.playGrenadeThrow();
    synth.playSingularityBoom();
    synth.playGrappleShoot();
    synth.playSlotBomb();
    synth.playWeaponForge();
    synth.playPortalWarp();
    synth.playSniperCharge();
    synth.playArchonMeteor();
    synth.playMissileIntercept();
    synth.playCoinRicochet(3);
    synth.playParryClang();
    synth.playShrineActivate('blood');
    synth.playBeaconComplete();
    synth.playDiscardBoost('blast-jump');
    synth.playDiscardBoost('phantom-dash');
    synth.playDiscardBoost('meteor-slam');
    synth.playObjectiveBreak();
    synth.playAwmShoot();
    const beforeBolt = fullEnv.startedSources.length;
    synth.playAwmBoltRack(0.44);
    const boltSrc = fullEnv.startedSources[beforeBolt];
    assert(boltSrc, 'Expected cached AWM bolt BufferSource');
    assert(
      boltSrc.playbackRate.value <= 1.22,
      `AWM bolt playbackRate too high at T8 speed: ${boltSrc.playbackRate.value}`
    );
    synth.playJetBoost();
    synth.playC4Throw();
    synth.playC4Stick(false, 6);
    synth.playC4Stick(true, 10);
    synth.playC4Beep(0.15);
    synth.playC4Beep(0.95);
    synth.playC4Beep(true);
    synth.playC4DetonatorClick();
    synth.playC4Detonate(false);
    synth.playC4Detonate(true);
    synth.playFlashlightToggle(true);
    synth.playFlashlightToggle(false);
    synth.playLaserToggle(true);
    synth.playLaserToggle(false);
    synth.playTacticalWheelTick();
    synth.playJiahaoStrobePulse();
    synth.playChipTrigger();
    synth.playTesseractPartBreak();

    // V13.4 knife quick-draw & swing in 'realistic' mode: real-recorded CC0 foley BufferSources (finite params, 0 square)
    const knifeSrcBefore = fullEnv.startedSources.length;
    const knifeOscBefore = fullEnv.startedOscs.length;
    for (const kId of ['butterfly', 'karambit', 'katana', 'phase', 'kunai', 'scythe']) {
      synth.playKnifeDraw(kId, 0, 'snap', 1.58);
      synth.playKnifeDraw(kId, 1, 'snap', 1.66);
      synth.playKnifeDraw(kId, 0, 'toss', 1.58);
      synth.playKnifeDraw(kId, 1);
      synth.playKnifeSwing(false, kId, 0);
      synth.playKnifeSwing(true, kId, 2);
    }
    const knifeRealSources = fullEnv.startedSources.slice(knifeSrcBefore);
    const knifeRealOscs = fullEnv.startedOscs.slice(knifeOscBefore);
    assert(
      knifeRealSources.length >= 24 * 1 + 12 * 2,
      `Realistic knife draw/swing emitted too few CC0 sample sources: ${knifeRealSources.length}`
    );
    assert.equal(
      knifeRealOscs.filter((o) => o.type === 'square').length,
      0,
      'Knife draw/swing emitted raw square oscillators!'
    );
    console.log(`  realistic knife draw/swing: ${knifeRealSources.length} real CC0 sample sources, 0 square`);

    // Assert zero raw square oscillators across all tested combat SFX in realistic profile!
    const squareOscs = fullEnv.startedOscs.filter((o) => o.type === 'square');
    assert.equal(squareOscs.length, 0, `Found ${squareOscs.length} raw square oscillators in realistic profile!`);

    // 3b. Hot-switch to 'classic' profile & verify classic procedural synth + square arcade cues work cleanly
    assert.equal(synth.getSfxProfile(), 'realistic');
    synth.setSfxProfile('classic');
    assert.equal(synth.getSfxProfile(), 'classic');
    const oscBeforeClassic = fullEnv.startedOscs.length;
    for (const arch of archetypes) {
      for (const el of elements) {
        synth.playShoot(arch, el);
      }
    }
    synth.playReload();
    synth.playPerfectReload();
    synth.playReloadJam();
    synth.playHit(false, 'armor');
    synth.playLayerBreak('armor');
    synth.playPlayerHurt(false);
    synth.playGrenadeThrow();
    synth.playParryClang();
    synth.playC4Beep(true);
    const classicKnifeOscBefore = fullEnv.startedOscs.length;
    for (const kId of ['butterfly', 'karambit', 'katana', 'phase', 'kunai', 'scythe']) {
      synth.playKnifeDraw(kId, 0, 'snap', 1.58);
      synth.playKnifeDraw(kId, 1, 'toss', 1.58);
    }
    const classicKnifeOscs = fullEnv.startedOscs.slice(classicKnifeOscBefore);
    assert(
      classicKnifeOscs.length >= 12 * 2,
      `Classic knife draw fallback emitted too few oscillators: ${classicKnifeOscs.length}`
    );
    const classicOscs = fullEnv.startedOscs.slice(oscBeforeClassic);
    const classicSquares = classicOscs.filter((o) => o.type === 'square');
    assert(classicSquares.length >= 6, `Expected classic arcade square cues, got ${classicSquares.length}`);

    // Hot-switch back to 'realistic' and verify immediate restoration (zero raw squares)
    synth.setSfxProfile('realistic');
    const oscBeforeRestore = fullEnv.startedOscs.length;
    synth.playShoot('carbine', 'kinetic');
    synth.playReload();
    synth.playPlayerHurt(false);
    const restoredSquares = fullEnv.startedOscs.slice(oscBeforeRestore).filter((o) => o.type === 'square');
    assert.equal(restoredSquares.length, 0, 'Switching back to realistic still emitted square waves!');

    synth.dispose();
    console.log(
      `PASS 3: Dual-profile WebAudio mock verified (realistic: 0 raw square waves, boltRate=${boltSrc.playbackRate.value.toFixed(3)}; classic: ${classicSquares.length} classic arcade square cues; live hot-switch OK).`
    );
  } finally {
    delete globalThis.window;
  }

  // 4. Minimal mock (no compressor, no convolver, no decodeAudioData) -> procedural fallbacks must work cleanly
  const minEnv = makeMockAudioContext({ full: false });
  globalThis.window = { AudioContext: minEnv.MockAudioContext };
  try {
    const synth = new FpsSoundSynth();
    for (const arch of ['carbine', 'twin', 'scatter', 'rail', 'sidearm', 'seeker']) {
      synth.playShoot(arch, 'incendiary');
    }
    synth.playReload();
    synth.playPerfectReload();
    synth.playAwmShoot();
    synth.playAwmBoltRack(0.6);
    synth.playJetBoost();
    synth.playC4Throw();
    synth.playC4Stick(true, 5);
    synth.playC4DetonatorClick();
    synth.playC4Detonate(true);
    synth.playFlashlightToggle(true);
    synth.playTacticalWheelTick();
    synth.playJiahaoStrobePulse();
    synth.playKnifeDraw('butterfly', 0, 'snap', 1.58);
    synth.playKnifeSwing(false, 'katana', 0);
    synth.dispose();
    console.log(`PASS 4: Minimal mock fallback verified (${minEnv.startedSources.length} noise/fallback sources).`);
  } finally {
    delete globalThis.window;
  }

  // 5. Decode-failure guard: failed decodes must NOT retry infinitely on repeated ensure() calls
  const failEnv = makeMockAudioContext({ full: true, decodeMode: 'fail' });
  globalThis.window = { AudioContext: failEnv.MockAudioContext };
  try {
    const synth = new FpsSoundSynth();
    synth.unlock();
    await new Promise((r) => setTimeout(r, 10));
    const afterFirst = failEnv.getDecodeCalls();
    for (let i = 0; i < 20; i++) {
      synth.playShoot('carbine', 'kinetic');
    }
    await new Promise((r) => setTimeout(r, 10));
    const afterLoop = failEnv.getDecodeCalls();
    assert.equal(afterLoop, afterFirst, `decodeAudioData retried on failure: first=${afterFirst}, after=${afterLoop}`);
    synth.dispose();
    console.log(`PASS 5: Decode-failure retry guard verified (decode calls stayed at ${afterFirst}).`);
  } finally {
    delete globalThis.window;
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
