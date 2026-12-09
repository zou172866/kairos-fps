import { clamp } from '../engine/math3d';
import { AWM_CC0_SFX_BASE64 } from './awmSfxCc0';
import type { AwmCc0SfxKey } from './awmSfxCc0';
import { GUN_CC0_SFX_BASE64 } from './gunSfxCc0';
import type { GunCc0SfxKey } from './gunSfxCc0';
import { JIAHAO_JET_SFX_BASE64 } from './jetSfxAsset';
import type { JiahaoJetSfxKey } from './jetSfxAsset';
import { JIAHAO_VOICE_BASE64 } from './jiahaoVoices';
import type { JiahaoVoiceKey } from './jiahaoVoices';
import { KNIFE_CC0_SFX_BASE64, KNIFE_CC0_SFX_KEYS } from './knifeSfxCc0';
import type { KnifeCc0SfxKey } from './knifeSfxCc0';
import { TACTICAL_CC0_SFX_BASE64, TACTICAL_CC0_SFX_KEYS } from './tacticalSfxCc0';
import type { TacticalCc0SfxKey } from './tacticalSfxCc0';
import { getMusicTrackMeta, getMusicTrackScore, midiToHz } from './musicTracks';
import type {
  AmbienceKind,
  ArpPreset,
  BassPreset,
  BassStep,
  CounterStyle,
  HatPreset,
  KickPreset,
  LeadPreset,
  PadPreset,
  SnarePreset,
} from './musicTracks';
import type {
  ArchetypeId,
  DiscardSkillId,
  ElementId,
  ElementalReactionId,
  KnifeSkinId,
  MusicTrackId,
  RarityId,
  SfxProfileId,
} from './types';

/**
 * Zero-asset procedural Web Audio API sound synthesizer for KAIROS VAULT FPS.
 * Safely no-ops in headless Node environments where window / AudioContext are absent.
 */
export class FpsSoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private sfxComp: DynamicsCompressorNode | null = null;
  private sfxReverbSend: GainNode | null = null;
  private sfxReverbConvolver: ConvolverNode | null = null;
  private musicBus: GainNode | null = null;
  private musicWarmth: BiquadFilterNode | null = null;
  private activeTrackBus: GainNode | null = null;
  private activeDuckBus: GainNode | null = null;
  private activeReverbSend: GainNode | null = null;
  private activeDelaySend: GainNode | null = null;
  private activeDelayFeedback: GainNode | null = null;
  private activeTrackId: MusicTrackId | null = null;
  private duckReleaseTime = 0;
  private reverbSend: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicComp: DynamicsCompressorNode | null = null;
  private musicVolume = 0.68;
  private musicPausedDuck = 1.0;
  private musicTargetCutoff = 18000;
  private noiseBuf: AudioBuffer | null = null;
  private satCurve: Float32Array<ArrayBuffer> | null = null;
  private jiahaoVoiceBuffers: Partial<Record<JiahaoVoiceKey, AudioBuffer>> = {};
  private jiahaoVoicePending: Partial<Record<JiahaoVoiceKey, Promise<AudioBuffer | null>>> = {};
  private awmSfxBuffers: Partial<Record<AwmCc0SfxKey, AudioBuffer>> = {};
  private awmSfxPending: Partial<Record<AwmCc0SfxKey, Promise<AudioBuffer | null>>> = {};
  private awmSfxFailed: Partial<Record<AwmCc0SfxKey, boolean>> = {};
  private gunSfxBuffers: Partial<Record<GunCc0SfxKey, AudioBuffer>> = {};
  private gunSfxPending: Partial<Record<GunCc0SfxKey, Promise<AudioBuffer | null>>> = {};
  private gunSfxFailed: Partial<Record<GunCc0SfxKey, boolean>> = {};
  private jetSfxBuffers: Partial<Record<JiahaoJetSfxKey, AudioBuffer>> = {};
  private jetSfxPending: Partial<Record<JiahaoJetSfxKey, Promise<AudioBuffer | null>>> = {};
  private jetSfxFailed: Partial<Record<JiahaoJetSfxKey, boolean>> = {};
  private knifeSfxBuffers: Partial<Record<KnifeCc0SfxKey, AudioBuffer>> = {};
  private knifeSfxPending: Partial<Record<KnifeCc0SfxKey, Promise<AudioBuffer | null>>> = {};
  private knifeSfxFailed: Partial<Record<KnifeCc0SfxKey, boolean>> = {};
  private tacticalSfxBuffers: Partial<Record<TacticalCc0SfxKey, AudioBuffer>> = {};
  private tacticalSfxPending: Partial<Record<TacticalCc0SfxKey, Promise<AudioBuffer | null>>> = {};
  private tacticalSfxFailed: Partial<Record<TacticalCc0SfxKey, boolean>> = {};
  private activeKnifeDrawGain: GainNode | null = null;
  private lastShootAudioTime = -10;
  private rapidShootHeat = 0;
  private activeJiahaoVoice: AudioBufferSourceNode | null = null;
  private activeJiahaoVoiceGain: GainNode | null = null;
  private jiahaoVoiceSeq = 0;
  /** Toggleable via Audio settings (default ON): Jiahao/Weilong's 3 embedded radio voice lines ('jet' | 'kill' | 'wipe'). */
  public jiahaoVoicesEnabled = true;
  /** Toggleable via Audio settings: 'realistic' (default V13.3 4-mic CC0 real guns + room tail) vs 'classic' (original V8/V12 synth; Jiahao stays on 'realistic'). */
  public sfxProfile: SfxProfileId = 'realistic';
  public enabled = true;
  public masterVolume = 0.85;

  public setSfxProfile(profile: SfxProfileId): void {
    this.sfxProfile = profile === 'classic' ? 'classic' : 'realistic';
  }

  public getSfxProfile(): SfxProfileId {
    return this.sfxProfile;
  }

  private getSoftSaturationCurve(): Float32Array<ArrayBuffer> {
    if (this.satCurve) return this.satCurve;
    const samples = 256;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    // Unity small-signal slope at x = 0 (d/dx tanh(d*x)/d = 1.0 => 0 dB gain boost)
    const drive = 1.65;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * drive) / drive;
    }
    this.satCurve = curve;
    return curve;
  }

  private createSoftClipper(ctx: AudioContext): WaveShaperNode {
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getSoftSaturationCurve();
    shaper.oversample = '2x';
    return shaper;
  }

  public setMasterVolume(vol: number): void {
    this.masterVolume = clamp(vol, 0, 1);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  /** Safely unlock/resume Web Audio on user gestures; no-ops in headless Node */
  public unlock(): void {
    this.ensure();
  }

  /** True only when an AudioContext exists and is actively running (unlocked by user gesture) */
  public isUnlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  /** Hardware AudioContext clock timestamp (seconds) when running, else null */
  public getAudioTime(): number | null {
    return this.ctx && this.ctx.state === 'running' ? this.ctx.currentTime : null;
  }

  /**
   * Smoothly fade out and detach the current per-track music sub-bus & reverb send
   * so lingering pads/tails never bleed across track switches, mute toggles, or Victory/GameOver.
   * Safe in headless / null-AudioContext environments.
   */
  public stopMusicFadeOut(fadeSec = 0.08): void {
    const oldBus = this.activeTrackBus;
    const oldRev = this.activeReverbSend;
    const oldDelay = this.activeDelaySend;
    const oldDelayFb = this.activeDelayFeedback;
    this.activeTrackBus = null;
    this.activeDuckBus = null;
    this.activeReverbSend = null;
    this.activeDelaySend = null;
    this.activeDelayFeedback = null;
    this.activeTrackId = null;
    this.duckReleaseTime = 0;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const safeFade = Math.max(0.015, Number.isFinite(fadeSec) ? fadeSec : 0.08);
    const fadeGainNode = (node: GainNode | null): void => {
      if (!node) return;
      const rawVal =
        typeof node.gain.value === 'number' && Number.isFinite(node.gain.value)
          ? node.gain.value
          : 1.0;
      const startVal = clamp(rawVal, 0.0002, 1.0);
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(startVal, now);
      node.gain.exponentialRampToValueAtTime(0.0001, now + safeFade);
    };
    fadeGainNode(oldBus);
    fadeGainNode(oldRev);
    fadeGainNode(oldDelay);
    fadeGainNode(oldDelayFb);
  }

  /**
   * Cleanly tear down and close the Web Audio context on component unmount / HMR reload
   * so no zombie AudioContext can keep playing alongside a new engine instance.
   */
  public dispose(): void {
    this.stopMusicFadeOut(0.03);
    this.stopJiahaoVoice();
    this.jiahaoVoiceBuffers = {};
    this.jiahaoVoicePending = {};
    this.awmSfxBuffers = {};
    this.awmSfxPending = {};
    this.awmSfxFailed = {};
    this.gunSfxBuffers = {};
    this.gunSfxPending = {};
    this.gunSfxFailed = {};
    this.jetSfxBuffers = {};
    this.jetSfxPending = {};
    this.jetSfxFailed = {};
    this.knifeSfxBuffers = {};
    this.knifeSfxPending = {};
    this.knifeSfxFailed = {};
    this.tacticalSfxBuffers = {};
    this.tacticalSfxPending = {};
    this.tacticalSfxFailed = {};
    this.activeKnifeDrawGain = null;
    this.lastShootAudioTime = -10;
    this.rapidShootHeat = 0;
    this.jiahaoVoiceSeq++;
    if (this.ctx) {
      const oldCtx = this.ctx;
      if (typeof oldCtx.close === 'function') {
        void oldCtx.close().catch(() => {});
      }
    }
    this.ctx = null;
    this.masterGain = null;
    this.sfxBus = null;
    this.sfxComp = null;
    this.sfxReverbSend = null;
    this.sfxReverbConvolver = null;
    this.musicBus = null;
    this.musicWarmth = null;
    this.activeTrackBus = null;
    this.activeDuckBus = null;
    this.activeReverbSend = null;
    this.activeDelaySend = null;
    this.activeDelayFeedback = null;
    this.activeTrackId = null;
    this.duckReleaseTime = 0;
    this.reverbSend = null;
    this.reverbConvolver = null;
    this.musicFilter = null;
    this.musicComp = null;
    this.noiseBuf = null;
  }

  public setMusicVolume(vol: number): void {
    if (!Number.isFinite(vol)) return;
    this.musicVolume = clamp(vol, 0, 1);
    if (this.musicBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(this.musicVolume * this.musicPausedDuck, now, 0.03);
    }
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  /**
   * Smoothly shape the music bus lowpass filter & pause ducking:
   * - normal: 18000 Hz, 1.0x gain
   * - paused: 1800 Hz, 0.55x gain
   * - bulletTime: 950 Hz (keeps 0.55x duck if also paused)
   * Completely safe when ctx is null / headless.
   */
  public setMusicMoodFilter(opts: { bulletTime: boolean; paused: boolean }): void {
    const targetFreq = opts.bulletTime ? 950 : opts.paused ? 1800 : 18000;
    const targetDuck = opts.paused ? 0.55 : 1.0;
    const freqChanged = Math.abs(targetFreq - this.musicTargetCutoff) > 0.5;
    const duckChanged = Math.abs(targetDuck - this.musicPausedDuck) > 0.001;
    this.musicTargetCutoff = targetFreq;
    this.musicPausedDuck = targetDuck;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.musicFilter && freqChanged) {
      this.musicFilter.frequency.cancelScheduledValues(now);
      this.musicFilter.frequency.setTargetAtTime(targetFreq, now, 0.065);
    }
    if (this.musicBus && duckChanged) {
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(this.musicVolume * this.musicPausedDuck, now, 0.055);
    }
  }

  private clampHz(hz: number): number {
    return clamp(hz, 24, 18000);
  }

  private buildStereoReverbIR(ctx: AudioContext): AudioBuffer {
    const sr = ctx.sampleRate;
    const durSec = 1.1;
    const len = Math.max(256, Math.round(sr * durSec));
    const onsetLen = Math.max(1, Math.round(sr * 0.01));
    const tailFadeLen = Math.max(1, Math.round(len * 0.06));
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const progress = i / len;
        const onset = i < onsetLen ? i / onsetLen : 1.0;
        const tailFade =
          i > len - tailFadeLen ? Math.max(0, (len - i) / tailFadeLen) : 1.0;
        const decay = Math.exp(-4.6 * progress);
        const white = Math.random() * 2 - 1;
        // Progressive 1-pole lowpass damping: brighter early reflections, velvety warm tail
        const alpha = 0.24 - 0.15 * progress;
        lp += alpha * (white - lp);
        data[i] = lp * onset * decay * tailFade * 0.58;
      }
    }
    return buf;
  }

  /** V13.2: Tight 0.44s stereo combat room/courtyard IR (crisp early reflections + clean tail for gunfire & explosions) */
  private buildCombatRoomIR(ctx: AudioContext): AudioBuffer {
    const sr = ctx.sampleRate;
    const durSec = 0.44;
    const len = Math.max(256, Math.round(sr * durSec));
    const tailFadeLen = Math.max(1, Math.round(len * 0.14));
    const buf = ctx.createBuffer(2, len, sr);
    const earlyTaps: readonly [number, number, number][] = [
      [0.006, 0.34, 0.28],
      [0.013, 0.24, 0.31],
      [0.022, 0.21, 0.17],
      [0.034, 0.15, 0.19],
      [0.049, 0.12, 0.10],
    ];
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const progress = i / len;
        const tailFade =
          i > len - tailFadeLen ? Math.max(0, (len - i) / tailFadeLen) : 1.0;
        const decay = Math.exp(-8.6 * progress);
        const white = Math.random() * 2 - 1;
        const alpha = 0.36 - 0.24 * progress;
        lp += alpha * (white - lp);
        data[i] = lp * decay * tailFade * 0.46;
      }
      for (const [tSec, lAmp, rAmp] of earlyTaps) {
        const tapIdx = Math.round(sr * (tSec + (ch === 1 ? 0.0014 : 0)));
        const amp = ch === 0 ? lAmp : rAmp;
        if (tapIdx > 0 && tapIdx + 3 < len) {
          data[tapIdx] += amp * 0.45;
          data[tapIdx + 1] += amp * 0.22;
          data[tapIdx + 2] -= amp * 0.12;
        }
      }
    }
    return buf;
  }

  private tapSfxReverb(ctx: AudioContext, source: AudioNode, amount: number, now: number): void {
    if (this.sfxProfile === 'classic' || !this.sfxReverbSend || amount <= 0.001) return;
    const tap = ctx.createGain();
    tap.gain.setValueAtTime(clamp(amount, 0.001, 0.65), now);
    source.connect(tap).connect(this.sfxReverbSend);
  }

  private createWarmLowpass(
    ctx: AudioContext,
    startHz: number,
    endHz: number,
    dur: number,
    now: number,
    q = 0.85
  ): BiquadFilterNode {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    if (this.sfxProfile === 'classic') {
      lp.frequency.setValueAtTime(18000, now);
      lp.Q.setValueAtTime(0.7, now);
      return lp;
    }
    lp.frequency.setValueAtTime(this.clampHz(startHz), now);
    if (Math.abs(endHz - startHz) > 1 && dur > 0.002) {
      lp.frequency.exponentialRampToValueAtTime(this.clampHz(endHz), now + dur);
    }
    lp.Q.setValueAtTime(q, now);
    return lp;
  }

  private decodeGunSfxBuffer(ctx: AudioContext, key: GunCc0SfxKey): Promise<AudioBuffer | null> {
    const cached = this.gunSfxBuffers[key];
    if (cached) return Promise.resolve(cached);
    if (this.gunSfxFailed[key]) return Promise.resolve(null);
    const pending = this.gunSfxPending[key];
    if (pending) return pending;
    if (typeof atob !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }
    const b64 = GUN_CC0_SFX_BASE64[key];
    if (!b64) return Promise.resolve(null);

    let task: Promise<AudioBuffer | null> | null = null;
    task = new Promise<AudioBuffer | null>((resolve) => {
      try {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const arrayBuf = bytes.buffer.slice(0);
        let settled = false;
        const finish = (buf: AudioBuffer | null) => {
          if (settled) return;
          settled = true;
          if (buf && this.ctx === ctx) {
            this.gunSfxBuffers[key] = buf;
          } else if (!buf && this.ctx === ctx) {
            this.gunSfxFailed[key] = true;
          }
          if (task && this.gunSfxPending[key] === task) {
            delete this.gunSfxPending[key];
          }
          resolve(buf);
        };
        const maybePromise = ctx.decodeAudioData(
          arrayBuf,
          (decoded) => finish(decoded),
          () => finish(null)
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          void maybePromise.then(
            (decoded) => finish(decoded),
            () => finish(null)
          );
        }
      } catch {
        if (this.ctx === ctx) {
          this.gunSfxFailed[key] = true;
        }
        if (task && this.gunSfxPending[key] === task) {
          delete this.gunSfxPending[key];
        }
        resolve(null);
      }
    });
    if (!this.gunSfxBuffers[key] && !this.gunSfxFailed[key]) {
      this.gunSfxPending[key] = task;
    }
    return task;
  }

  private decodeKnifeSfxBuffer(ctx: AudioContext, key: KnifeCc0SfxKey): Promise<AudioBuffer | null> {
    const cached = this.knifeSfxBuffers[key];
    if (cached) return Promise.resolve(cached);
    if (this.knifeSfxFailed[key]) return Promise.resolve(null);
    const pending = this.knifeSfxPending[key];
    if (pending) return pending;
    if (typeof atob !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }
    const b64 = KNIFE_CC0_SFX_BASE64[key];
    if (!b64) return Promise.resolve(null);

    let task: Promise<AudioBuffer | null> | null = null;
    task = new Promise<AudioBuffer | null>((resolve) => {
      try {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const arrayBuf = bytes.buffer.slice(0);
        let settled = false;
        const finish = (buf: AudioBuffer | null) => {
          if (settled) return;
          settled = true;
          if (buf && this.ctx === ctx) {
            this.knifeSfxBuffers[key] = buf;
          } else if (!buf && this.ctx === ctx) {
            this.knifeSfxFailed[key] = true;
          }
          if (task && this.knifeSfxPending[key] === task) {
            delete this.knifeSfxPending[key];
          }
          resolve(buf);
        };
        const maybePromise = ctx.decodeAudioData(
          arrayBuf,
          (decoded) => finish(decoded),
          () => finish(null)
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          void maybePromise.then(
            (decoded) => finish(decoded),
            () => finish(null)
          );
        }
      } catch {
        if (this.ctx === ctx) {
          this.knifeSfxFailed[key] = true;
        }
        if (task && this.knifeSfxPending[key] === task) {
          delete this.knifeSfxPending[key];
        }
        resolve(null);
      }
    });
    if (!this.knifeSfxBuffers[key] && !this.knifeSfxFailed[key]) {
      this.knifeSfxPending[key] = task;
    }
    return task;
  }

  private fadeOutActiveKnifeDraw(now: number): void {
    const prev = this.activeKnifeDrawGain;
    this.activeKnifeDrawGain = null;
    if (!prev) return;
    const rawVal =
      typeof prev.gain.value === 'number' && Number.isFinite(prev.gain.value) ? prev.gain.value : 1.0;
    const startVal = clamp(rawVal, 0.0002, 1.0);
    prev.gain.cancelScheduledValues(now);
    prev.gain.setValueAtTime(startVal, now);
    prev.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
  }

  private playKnifeSample(
    ctx: AudioContext,
    dest: AudioNode,
    key: KnifeCc0SfxKey,
    now: number,
    tOff: number,
    gainVal: number,
    rate = 1.0,
    reverbAmt = 0.14
  ): boolean {
    const buf = this.knifeSfxBuffers[key];
    if (!buf) return false;
    const t0 = now + Math.max(0, tOff);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(clamp(rate, 0.5, 1.85), t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(clamp(gainVal, 0.001, 1.25), t0);
    src.connect(g).connect(dest);
    if (reverbAmt > 0.001) {
      this.tapSfxReverb(ctx, g, reverbAmt, t0);
    }
    src.start(t0);
    return true;
  }

  private decodeTacticalSfxBuffer(
    ctx: AudioContext,
    key: TacticalCc0SfxKey
  ): Promise<AudioBuffer | null> {
    const cached = this.tacticalSfxBuffers[key];
    if (cached) return Promise.resolve(cached);
    if (this.tacticalSfxFailed[key]) return Promise.resolve(null);
    const pending = this.tacticalSfxPending[key];
    if (pending) return pending;
    if (typeof atob !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }
    const b64 = TACTICAL_CC0_SFX_BASE64[key];
    if (!b64) return Promise.resolve(null);

    const task = new Promise<AudioBuffer | null>((resolve) => {
      try {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i);
        }
        const arrayBuf = bytes.buffer.slice(0);
        let settled = false;
        const finish = (buf: AudioBuffer | null) => {
          if (settled) return;
          settled = true;
          if (buf && this.ctx === ctx) {
            this.tacticalSfxBuffers[key] = buf;
          } else if (!buf && this.ctx === ctx) {
            this.tacticalSfxFailed[key] = true;
          }
          if (this.tacticalSfxPending[key] === task) {
            delete this.tacticalSfxPending[key];
          }
          resolve(buf);
        };
        const maybePromise = ctx.decodeAudioData(
          arrayBuf,
          (decoded) => finish(decoded),
          () => finish(null)
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(
            (decoded) => finish(decoded),
            () => finish(null)
          );
        }
      } catch {
        this.tacticalSfxFailed[key] = true;
        resolve(null);
      }
    });
    if (!this.tacticalSfxBuffers[key] && !this.tacticalSfxFailed[key]) {
      this.tacticalSfxPending[key] = task;
    }
    return task;
  }

  private playTacticalSample(
    ctx: AudioContext,
    dest: AudioNode,
    key: TacticalCc0SfxKey,
    now: number,
    tOff: number,
    gainVal: number,
    rate = 1.0,
    reverbAmt = 0.12,
    lpHz = 0,
    hpHz = 0
  ): boolean {
    if (this.sfxProfile === 'classic') return false;
    const buf = this.tacticalSfxBuffers[key];
    if (!buf) {
      void this.decodeTacticalSfxBuffer(ctx, key);
      return false;
    }
    const t0 = now + Math.max(0, tOff);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(clamp(rate, 0.5, 1.85), t0);
    let chain: AudioNode = src;
    if (hpHz > 0) {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(this.clampHz(hpHz), t0);
      chain = chain.connect(hp);
    }
    if (lpHz > 0) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(this.clampHz(lpHz), t0);
      chain = chain.connect(lp);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(clamp(gainVal, 0.001, 1.25), t0);
    chain.connect(g).connect(dest);
    if (reverbAmt > 0.001) {
      this.tapSfxReverb(ctx, g, reverbAmt, t0);
    }
    src.start(t0);
    return true;
  }

  private ensure(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.masterGain && this.ctx) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (!this.sfxBus && this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.setValueAtTime(1.0, now);
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        this.sfxComp = this.ctx.createDynamicsCompressor();
        this.sfxComp.threshold.setValueAtTime(-10, now);
        this.sfxComp.knee.setValueAtTime(10, now);
        this.sfxComp.ratio.setValueAtTime(4.0, now);
        this.sfxComp.attack.setValueAtTime(0.002, now);
        this.sfxComp.release.setValueAtTime(0.09, now);
        this.sfxBus.connect(this.sfxComp).connect(this.masterGain);
      } else {
        this.sfxBus.connect(this.masterGain);
      }

      if (typeof this.ctx.createConvolver === 'function') {
        this.sfxReverbSend = this.ctx.createGain();
        this.sfxReverbSend.gain.setValueAtTime(1.0, now);
        const sfxRevHp = this.ctx.createBiquadFilter();
        sfxRevHp.type = 'highpass';
        sfxRevHp.frequency.setValueAtTime(300, now);
        const sfxRevLp = this.ctx.createBiquadFilter();
        sfxRevLp.type = 'lowpass';
        sfxRevLp.frequency.setValueAtTime(4200, now);
        this.sfxReverbConvolver = this.ctx.createConvolver();
        this.sfxReverbConvolver.buffer = this.buildCombatRoomIR(this.ctx);
        this.sfxReverbSend
          .connect(sfxRevHp)
          .connect(sfxRevLp)
          .connect(this.sfxReverbConvolver)
          .connect(this.sfxBus);
      }
    }
    if (!this.musicBus && this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.setValueAtTime(this.musicVolume * this.musicPausedDuck, now);
      this.musicWarmth = this.ctx.createBiquadFilter();
      this.musicWarmth.type = 'highshelf';
      this.musicWarmth.frequency.setValueAtTime(4600, now);
      this.musicWarmth.gain.setValueAtTime(-3.5, now);
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.Q.setValueAtTime(0.75, now);
      this.musicFilter.frequency.setValueAtTime(this.musicTargetCutoff, now);
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        this.musicComp = this.ctx.createDynamicsCompressor();
        this.musicComp.threshold.setValueAtTime(-14, now);
        this.musicComp.knee.setValueAtTime(14, now);
        this.musicComp.ratio.setValueAtTime(2.5, now);
        this.musicComp.attack.setValueAtTime(0.008, now);
        this.musicComp.release.setValueAtTime(0.14, now);
        this.musicBus
          .connect(this.musicWarmth)
          .connect(this.musicFilter)
          .connect(this.musicComp)
          .connect(this.masterGain);
      } else {
        this.musicBus
          .connect(this.musicWarmth)
          .connect(this.musicFilter)
          .connect(this.masterGain);
      }

      // Procedural zero-asset Stereo Plate/Room Reverb send (gracefully optional for mock contexts)
      if (typeof this.ctx.createConvolver === 'function') {
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.setValueAtTime(1.0, now);
        const revHp = this.ctx.createBiquadFilter();
        revHp.type = 'highpass';
        revHp.frequency.setValueAtTime(240, now);
        const revLp = this.ctx.createBiquadFilter();
        revLp.type = 'lowpass';
        revLp.frequency.setValueAtTime(3400, now);
        this.reverbConvolver = this.ctx.createConvolver();
        this.reverbConvolver.buffer = this.buildStereoReverbIR(this.ctx);
        this.reverbSend
          .connect(revHp)
          .connect(revLp)
          .connect(this.reverbConvolver)
          .connect(this.musicBus);
      }
    }
    if (!this.noiseBuf && this.ctx) {
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, Math.round(sr * 1.2), sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    }
    if (this.ctx) {
      if (!this.awmSfxBuffers.shot && !this.awmSfxPending.shot && !this.awmSfxFailed.shot) {
        void this.decodeAwmSfxBuffer(this.ctx, 'shot');
      }
      if (!this.awmSfxBuffers.bolt && !this.awmSfxPending.bolt && !this.awmSfxFailed.bolt) {
        void this.decodeAwmSfxBuffer(this.ctx, 'bolt');
      }
      if (!this.jetSfxBuffers.boost && !this.jetSfxPending.boost && !this.jetSfxFailed.boost) {
        void this.decodeJetSfxBuffer(this.ctx, 'boost');
      }
      const gunKeys: readonly GunCc0SfxKey[] = [
        'carbine',
        'twin',
        'scatter',
        'rail',
        'sidearm',
        'seeker',
        'reloadRifle',
        'reloadPistol',
      ];
      for (const gk of gunKeys) {
        if (!this.gunSfxBuffers[gk] && !this.gunSfxPending[gk] && !this.gunSfxFailed[gk]) {
          void this.decodeGunSfxBuffer(this.ctx, gk);
        }
      }
      for (const kk of KNIFE_CC0_SFX_KEYS) {
        if (!this.knifeSfxBuffers[kk] && !this.knifeSfxPending[kk] && !this.knifeSfxFailed[kk]) {
          void this.decodeKnifeSfxBuffer(this.ctx, kk);
        }
      }
      for (const tk of TACTICAL_CC0_SFX_KEYS) {
        if (!this.tacticalSfxBuffers[tk] && !this.tacticalSfxPending[tk] && !this.tacticalSfxFailed[tk]) {
          void this.decodeTacticalSfxBuffer(this.ctx, tk);
        }
      }
    }
    if (!this.ctx || !this.masterGain) return null;
    return { ctx: this.ctx, out: this.sfxBus ?? this.masterGain };
  }

  /** V13.2: Physical Elemental Firing Texture Overlay (zero cheesy raw sawtooth laser pews!) */
  private layerElementalShotTexture(
    ctx: AudioContext,
    out: GainNode,
    element: ElementId,
    now: number,
    rapidScale: number
  ): void {
    if (element === 'kinetic') return;
    if (element === 'shock') {
      if (this.noiseBuf) {
        const arc = ctx.createBufferSource();
        arc.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3600, now);
        bp.frequency.exponentialRampToValueAtTime(1650, now + 0.042);
        bp.Q.setValueAtTime(2.4, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.085 * rapidScale, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.048);
        arc.connect(bp).connect(g).connect(out);
        arc.start(now);
        arc.stop(now + 0.055);
      }
      const hum = ctx.createOscillator();
      const hg = ctx.createGain();
      hum.type = 'triangle';
      hum.frequency.setValueAtTime(880, now);
      hum.frequency.exponentialRampToValueAtTime(420, now + 0.04);
      hg.gain.setValueAtTime(0.03 * rapidScale, now);
      hg.gain.exponentialRampToValueAtTime(0.0008, now + 0.046);
      hum.connect(hg).connect(out);
      hum.start(now);
      hum.stop(now + 0.052);
    } else if (element === 'cryo') {
      if (this.noiseBuf) {
        const frost = ctx.createBufferSource();
        frost.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(4200, now);
        const fg = ctx.createGain();
        fg.gain.setValueAtTime(0.068 * rapidScale, now);
        fg.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
        frost.connect(hp).connect(fg).connect(out);
        frost.start(now);
        frost.stop(now + 0.062);
      }
      const chime = ctx.createOscillator();
      const cg = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(2680, now);
      chime.frequency.exponentialRampToValueAtTime(1920, now + 0.052);
      cg.gain.setValueAtTime(0.026 * rapidScale, now);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
      chime.connect(cg).connect(out);
      chime.start(now);
      chime.stop(now + 0.068);
    } else if (element === 'incendiary') {
      if (this.noiseBuf) {
        const flare = ctx.createBufferSource();
        flare.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(520, now);
        bp.frequency.exponentialRampToValueAtTime(1180, now + 0.028);
        bp.frequency.exponentialRampToValueAtTime(290, now + 0.095);
        bp.Q.setValueAtTime(1.15, now);
        const fg = ctx.createGain();
        fg.gain.setValueAtTime(0.115 * rapidScale, now);
        fg.gain.exponentialRampToValueAtTime(0.0008, now + 0.105);
        flare.connect(bp).connect(fg).connect(out);
        flare.start(now);
        flare.stop(now + 0.115);
      }
    } else if (element === 'corrosive') {
      if (this.noiseBuf) {
        const hiss = ctx.createBufferSource();
        hiss.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2350, now);
        bp.frequency.exponentialRampToValueAtTime(980, now + 0.075);
        bp.Q.setValueAtTime(2.0, now);
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.088 * rapidScale, now);
        hg.gain.exponentialRampToValueAtTime(0.0008, now + 0.082);
        hiss.connect(bp).connect(hg).connect(out);
        hiss.start(now);
        hiss.stop(now + 0.09);
      }
    }
  }

  /** Classic V8 3-Layer Procedural Firearm Synthesis (preserved intact for 'classic' SFX profile) */
  private playShootClassic(ctx: AudioContext, out: GainNode, archetype: ArchetypeId, element: ElementId): void {
    if (!this.noiseBuf) return;
    const now = ctx.currentTime;
    const jitter = 0.97 + Math.random() * 0.06;

    // Layer 1: Sub-Bass Body Punch routed through soft-saturation WaveShaperNode
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    const clipper = this.createSoftClipper(ctx);
    subOsc.type = archetype === 'twin' ? 'sine' : 'triangle';
    const subStart =
      archetype === 'scatter'
        ? 118
        : archetype === 'rail'
          ? 190
          : archetype === 'sidearm'
            ? 162
            : archetype === 'carbine'
              ? 148
              : archetype === 'seeker'
                ? 156
                : 145;
    const subEnd =
      archetype === 'scatter'
        ? 32
        : archetype === 'rail'
          ? 44
          : archetype === 'sidearm'
            ? 40
            : archetype === 'carbine'
              ? 42
              : 36;
    const subDur =
      archetype === 'scatter'
        ? 0.175
        : archetype === 'rail'
          ? 0.155
          : archetype === 'sidearm'
            ? 0.09
            : archetype === 'twin'
              ? 0.08
              : 0.105;
    const subAmp =
      archetype === 'scatter'
        ? 0.29
        : archetype === 'rail'
          ? 0.25
          : archetype === 'sidearm'
            ? 0.225
            : archetype === 'twin'
              ? 0.17
              : 0.21;
    subOsc.frequency.setValueAtTime(subStart * jitter, now);
    subOsc.frequency.exponentialRampToValueAtTime(subEnd, now + subDur);
    subGain.gain.setValueAtTime(subAmp, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + subDur);
    subOsc.connect(subGain).connect(clipper).connect(out);
    subOsc.start(now);
    subOsc.stop(now + subDur + 0.015);

    // Layer 2: Archetype-Tailored Mid-Crack Noise Blast (+ Highshelf crispness)
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    const crackDur =
      archetype === 'scatter'
        ? 0.17
        : archetype === 'rail'
          ? 0.155
          : archetype === 'sidearm'
            ? 0.084
            : archetype === 'twin'
              ? 0.072
              : 0.095;
    if (archetype === 'rail') {
      bp.frequency.setValueAtTime(2600 * jitter, now);
      bp.frequency.exponentialRampToValueAtTime(900, now + crackDur);
      bp.Q.setValueAtTime(3.2, now);
    } else if (archetype === 'scatter') {
      bp.frequency.setValueAtTime(540 * jitter, now);
      bp.frequency.exponentialRampToValueAtTime(260, now + crackDur);
      bp.Q.setValueAtTime(0.8, now);
    } else if (archetype === 'sidearm') {
      bp.frequency.setValueAtTime(1780 * jitter, now);
      bp.frequency.exponentialRampToValueAtTime(1120, now + crackDur);
      bp.Q.setValueAtTime(1.65, now);
    } else if (archetype === 'carbine') {
      bp.frequency.setValueAtTime(1450 * jitter, now);
      bp.Q.setValueAtTime(1.25, now);
    } else if (archetype === 'twin') {
      bp.frequency.setValueAtTime(1650 * jitter, now);
      bp.Q.setValueAtTime(1.4, now);
    } else {
      bp.frequency.setValueAtTime(1950 * jitter, now);
      bp.Q.setValueAtTime(2.4, now);
    }
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.setValueAtTime(2200, now);
    shelf.gain.setValueAtTime(archetype === 'scatter' ? 2.5 : archetype === 'sidearm' ? 4.5 : 4.0, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(
      archetype === 'scatter'
        ? 0.25
        : archetype === 'rail'
          ? 0.2
          : archetype === 'sidearm'
            ? 0.185
            : archetype === 'twin'
              ? 0.14
              : 0.17,
      now
    );
    nGain.gain.exponentialRampToValueAtTime(0.001, now + crackDur);
    noise.connect(bp).connect(shelf).connect(nGain).connect(out);
    noise.start(now);
    noise.stop(now + crackDur + 0.015);

    // Optional rail/elemental harmonic signature overlay
    if (archetype === 'rail' || element !== 'kinetic') {
      const sigOsc = ctx.createOscillator();
      const sigGain = ctx.createGain();
      sigOsc.type = archetype === 'rail' || element === 'shock' ? 'sawtooth' : 'triangle';
      const f0 =
        archetype === 'rail'
          ? 740
          : element === 'shock'
            ? 1120
            : element === 'cryo'
              ? 1680
              : element === 'corrosive'
                ? 560
                : 390;
      const f1 = archetype === 'rail' ? 140 : element === 'cryo' ? 920 : 120;
      const sigDur = archetype === 'rail' ? 0.14 : 0.075;
      sigOsc.frequency.setValueAtTime(f0 * jitter, now);
      sigOsc.frequency.exponentialRampToValueAtTime(f1, now + sigDur);
      sigGain.gain.setValueAtTime(archetype === 'rail' ? 0.085 : 0.045, now);
      sigGain.gain.exponentialRampToValueAtTime(0.001, now + sigDur);
      sigOsc.connect(sigGain).connect(out);
      sigOsc.start(now);
      sigOsc.stop(now + sigDur + 0.01);
    }

    // Layer 3: High Mechanical Bolt / Firing-Pin Transient (18ms crisp metallic click)
    const boltOsc = ctx.createOscillator();
    const boltGain = ctx.createGain();
    boltOsc.type = 'triangle';
    const boltFreq =
      archetype === 'rail'
        ? 4950
        : archetype === 'sidearm'
          ? 4650
          : archetype === 'scatter'
            ? 3550
            : archetype === 'twin'
              ? 4400
              : 4050;
    boltOsc.frequency.setValueAtTime(boltFreq * jitter, now);
    boltOsc.frequency.exponentialRampToValueAtTime(1650, now + 0.018);
    boltGain.gain.setValueAtTime(archetype === 'sidearm' ? 0.095 : 0.085, now);
    boltGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    boltOsc.connect(boltGain).connect(out);
    boltOsc.start(now);
    boltOsc.stop(now + 0.022);

    const boltNoise = ctx.createBufferSource();
    boltNoise.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(archetype === 'sidearm' ? 3850 : 3600, now);
    const bnGain = ctx.createGain();
    bnGain.gain.setValueAtTime(archetype === 'sidearm' ? 0.098 : 0.09, now);
    bnGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    boltNoise.connect(hp).connect(bnGain).connect(out);
    boltNoise.start(now);
    boltNoise.stop(now + 0.022);
  }

  /** V13.2: CC0 Real-Recorded Multi-Mic Firearm Core + Dynamic Rapid-Fire Relief + Physical Elemental Overlays & Room Tail */
  public playShoot(archetype: ArchetypeId, element: ElementId): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    if (this.sfxProfile === 'classic') {
      this.playShootClassic(ctx, out, archetype, element);
      return;
    }
    const now = ctx.currentTime;

    // Track rapid-fire heat so high-ROF full-auto bursts sound cohesive, weighty, and non-fatiguing
    const dtShot = now - this.lastShootAudioTime;
    if (dtShot > 0 && dtShot < 0.22) {
      this.rapidShootHeat = clamp(this.rapidShootHeat * Math.exp(-dtShot * 6.0) + (0.22 - dtShot) * 1.85, 0, 1);
    } else {
      this.rapidShootHeat = 0;
    }
    this.lastShootAudioTime = now;
    const rapidGainScale = 1.0 - this.rapidShootHeat * 0.22;

    const cached = this.gunSfxBuffers[archetype];
    if (cached) {
      const src = ctx.createBufferSource();
      src.buffer = cached;
      const rateSpan = archetype === 'scatter' || archetype === 'rail' ? 0.048 : 0.072;
      src.playbackRate.setValueAtTime(1.0 - rateSpan * 0.5 + Math.random() * rateSpan, now);

      // Dynamic micro-tone filter prevents identical "machine-gun photocopy" ear fatigue
      const toneLp = ctx.createBiquadFilter();
      toneLp.type = 'lowpass';
      const baseCut =
        archetype === 'scatter'
          ? 11200
          : archetype === 'twin'
            ? 10800
            : archetype === 'rail'
              ? 13800
              : 12400;
      const toneCut = this.clampHz(baseCut - this.rapidShootHeat * 2600 + (Math.random() - 0.5) * 1400);
      toneLp.frequency.setValueAtTime(toneCut, now);
      toneLp.Q.setValueAtTime(0.65, now);

      const baseGain =
        archetype === 'scatter'
          ? 0.84
          : archetype === 'rail'
            ? 0.8
            : archetype === 'sidearm'
              ? 0.74
              : archetype === 'carbine'
                ? 0.72
                : archetype === 'seeker'
                  ? 0.68
                  : 0.62;
      const g = ctx.createGain();
      g.gain.setValueAtTime(baseGain * rapidGainScale, now);
      src.connect(toneLp).connect(g).connect(out);

      const revAmt =
        archetype === 'scatter' || archetype === 'rail'
          ? 0.24
          : archetype === 'twin'
            ? 0.11
            : 0.17;
      this.tapSfxReverb(ctx, g, revAmt * rapidGainScale, now);
      src.start(now);

      // Archetype tactile mechanical/signature accent
      if (archetype === 'rail') {
        const coil = ctx.createOscillator();
        const coilBp = ctx.createBiquadFilter();
        const cg = ctx.createGain();
        coil.type = 'triangle';
        coil.frequency.setValueAtTime(540 * (0.97 + Math.random() * 0.06), now);
        coil.frequency.exponentialRampToValueAtTime(145, now + 0.16);
        coilBp.type = 'bandpass';
        coilBp.frequency.setValueAtTime(980, now);
        coilBp.Q.setValueAtTime(1.8, now);
        cg.gain.setValueAtTime(0.085, now);
        cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
        coil.connect(coilBp).connect(cg).connect(out);
        coil.start(now);
        coil.stop(now + 0.195);
      } else if (archetype === 'seeker') {
        const lock = ctx.createOscillator();
        const lg = ctx.createGain();
        lock.type = 'sine';
        lock.frequency.setValueAtTime(2250, now);
        lock.frequency.exponentialRampToValueAtTime(1580, now + 0.028);
        lg.gain.setValueAtTime(0.032 * rapidGainScale, now);
        lg.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
        lock.connect(lg).connect(out);
        lock.start(now);
        lock.stop(now + 0.038);
      } else if (archetype === 'scatter' && this.noiseBuf) {
        // Subtle crisp pump-action bolt-shuck mechanical tail at +0.20s
        const tPump = now + 0.2;
        const shuck = ctx.createBufferSource();
        shuck.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1750, tPump);
        bp.frequency.exponentialRampToValueAtTime(1180, tPump + 0.055);
        bp.Q.setValueAtTime(2.2, tPump);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.001, tPump);
        sg.gain.linearRampToValueAtTime(0.062, tPump + 0.006);
        sg.gain.exponentialRampToValueAtTime(0.0008, tPump + 0.068);
        shuck.connect(bp).connect(sg).connect(out);
        shuck.start(tPump);
        shuck.stop(tPump + 0.075);
      }

      this.layerElementalShotTexture(ctx, out, element, now, rapidGainScale);
      return;
    }

    // Zero-latency upgraded multi-layer procedural fallback while MP3s pre-decode (or headless mock)
    void this.decodeGunSfxBuffer(ctx, archetype);
    if (!this.noiseBuf) return;
    const jitter = 0.965 + Math.random() * 0.07;

    // Layer 1: Chest-pressure gunpowder sub-punch through soft clipper
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    const clipper = this.createSoftClipper(ctx);
    subOsc.type = archetype === 'twin' ? 'sine' : 'triangle';
    const subStart =
      archetype === 'scatter'
        ? 112
        : archetype === 'rail'
          ? 156
          : archetype === 'sidearm'
            ? 142
            : archetype === 'carbine'
              ? 134
              : archetype === 'seeker'
                ? 144
                : 138;
    const subEnd = archetype === 'scatter' ? 30 : archetype === 'rail' ? 38 : 42;
    const subDur =
      archetype === 'scatter'
        ? 0.21
        : archetype === 'rail'
          ? 0.19
          : archetype === 'twin'
            ? 0.095
            : 0.13;
    const subAmp =
      (archetype === 'scatter'
        ? 0.44
        : archetype === 'rail'
          ? 0.38
          : archetype === 'sidearm'
            ? 0.34
            : archetype === 'twin'
              ? 0.25
              : 0.32) * rapidGainScale;
    subOsc.frequency.setValueAtTime(subStart * jitter, now);
    subOsc.frequency.exponentialRampToValueAtTime(subEnd, now + subDur);
    subGain.gain.setValueAtTime(subAmp, now);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + subDur + 0.02);
    subOsc.connect(subGain).connect(clipper).connect(out);
    subOsc.start(now);
    subOsc.stop(now + subDur + 0.03);

    // Layer 2: Broadband muzzle blast with realistic lowpass decay tail + room reverb tap
    const blast = ctx.createBufferSource();
    blast.buffer = this.noiseBuf;
    const blastDur =
      archetype === 'scatter'
        ? 0.38
        : archetype === 'rail'
          ? 0.36
          : archetype === 'twin'
            ? 0.16
            : 0.24;
    const lp = this.createWarmLowpass(
      ctx,
      (archetype === 'scatter' ? 1900 : archetype === 'rail' ? 3400 : 2800) * jitter,
      archetype === 'scatter' ? 220 : 340,
      blastDur * 0.72,
      now,
      0.8
    );
    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(
      (archetype === 'scatter' ? 0.38 : archetype === 'rail' ? 0.32 : archetype === 'twin' ? 0.22 : 0.28) *
        rapidGainScale,
      now
    );
    bGain.gain.exponentialRampToValueAtTime(0.0008, now + blastDur);
    blast.connect(lp).connect(bGain).connect(out);
    this.tapSfxReverb(ctx, bGain, archetype === 'scatter' || archetype === 'rail' ? 0.28 : 0.2, now);
    blast.start(now);
    blast.stop(now + blastDur + 0.02);

    // Layer 3: Crisp supersonic muzzle crack transient (22ms)
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(archetype === 'scatter' ? 1800 : 2600, now);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.18 * rapidGainScale, now);
    cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.024);
    crack.connect(hp).connect(cg).connect(out);
    crack.start(now);
    crack.stop(now + 0.03);

    this.layerElementalShotTexture(ctx, out, element, now, rapidGainScale);
  }

  /** Iconic Hellwalker distorted heavy metal guitar power chord riff */
  public playHellwalkerGuitar(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Crunchy shotgun blast foundation
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.Q.setValueAtTime(1.0, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(bp).connect(ng).connect(out);
    noise.start(now);
    noise.stop(now + 0.2);

    // Distorted E5 -> G5 power chord guitar strum
    const notes = [
      { t: 0.0, freqs: [164.81, 246.94, 329.63], dur: 0.22 },
      { t: 0.09, freqs: [196.0, 293.66, 392.0], dur: 0.28 },
    ];
    for (const chord of notes) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400, now + chord.t);
      lp.frequency.exponentialRampToValueAtTime(620, now + chord.t + chord.dur);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, now + chord.t);
      cg.gain.linearRampToValueAtTime(0.11, now + chord.t + 0.012);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + chord.t + chord.dur);
      lp.connect(cg).connect(out);
      for (const hz of chord.freqs) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(hz, now + chord.t);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 14, now + chord.t);
        osc.connect(lp);
        osc.start(now + chord.t);
        osc.stop(now + chord.t + chord.dur + 0.02);
      }
    }
  }

  /** V8 Dual-Layer Crisp Borderlands HEADSHOT DING! (crunch transient + triple-harmonic golden chime) */
  public playHeadshotDing(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Layer 1: Crisp 28ms impact crunch burst at 1900Hz
    if (this.noiseBuf) {
      const crunch = ctx.createBufferSource();
      crunch.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, now);
      bp.Q.setValueAtTime(1.8, now);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.16, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      crunch.connect(bp).connect(cg).connect(out);
      crunch.start(now);
      crunch.stop(now + 0.032);
    }

    // Layer 2: Triple-harmonic golden chime (2150 / 3220 / 4300 Hz)
    const harmonics = [
      { hz: 2150, amp: 0.12, dur: 0.21, type: 'triangle' as OscillatorType },
      { hz: 3220, amp: 0.085, dur: 0.18, type: 'sine' as OscillatorType },
      { hz: 4300, amp: 0.055, dur: 0.14, type: 'sine' as OscillatorType },
    ];
    for (const h of harmonics) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = h.type;
      osc.frequency.setValueAtTime(h.hz, now);
      osc.frequency.exponentialRampToValueAtTime(h.hz * 1.045, now + 0.085);
      g.gain.setValueAtTime(h.amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + h.dur);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + h.dur + 0.015);
    }
  }

  /** V8 3-Material Impact Synthesizer: Shield electric-glass / Armor metallic clank / Flesh visceral thud (+ crit sparkle) */
  public playHit(isCrit: boolean, layer: 'shield' | 'armor' | 'flesh' = 'flesh'): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (layer === 'shield') {
      if (this.noiseBuf) {
        const snap = ctx.createBufferSource();
        snap.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3600, now);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.115, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        snap.connect(hp).connect(sg).connect(out);
        snap.start(now);
        snap.stop(now + 0.03);
      }
      const ping = ctx.createOscillator();
      const pg = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1650, now);
      ping.frequency.exponentialRampToValueAtTime(2450, now + 0.07);
      pg.gain.setValueAtTime(0.09, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      ping.connect(pg).connect(out);
      ping.start(now);
      ping.stop(now + 0.095);
    } else if (layer === 'armor') {
      if (this.sfxProfile === 'classic') {
        [
          { hz: 1480, amp: 0.085, dur: 0.075, type: 'triangle' as OscillatorType },
          { hz: 2290, amp: 0.065, dur: 0.06, type: 'square' as OscillatorType },
        ].forEach((m) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = m.type;
          osc.frequency.setValueAtTime(m.hz, now);
          osc.frequency.exponentialRampToValueAtTime(m.hz * 0.88, now + m.dur);
          g.gain.setValueAtTime(m.amp, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + m.dur);
          osc.connect(g).connect(out);
          osc.start(now);
          osc.stop(now + m.dur + 0.01);
        });
      } else {
        // Crisp inharmonic steel-plate clank (filtered triangle harmonics + metallic ping, zero raw square buzz)
        const plateLp = this.createWarmLowpass(ctx, 3600, 1400, 0.075, now, 1.1);
        plateLp.connect(out);
        [
          { hz: 1480, amp: 0.095, dur: 0.075, type: 'triangle' as OscillatorType },
          { hz: 2340, amp: 0.068, dur: 0.058, type: 'triangle' as OscillatorType },
          { hz: 3420, amp: 0.036, dur: 0.042, type: 'sine' as OscillatorType },
        ].forEach((m) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = m.type;
          osc.frequency.setValueAtTime(m.hz, now);
          osc.frequency.exponentialRampToValueAtTime(m.hz * 0.9, now + m.dur);
          g.gain.setValueAtTime(m.amp, now);
          g.gain.exponentialRampToValueAtTime(0.0008, now + m.dur);
          osc.connect(g).connect(plateLp);
          osc.start(now);
          osc.stop(now + m.dur + 0.01);
        });
      }
      if (this.noiseBuf) {
        const click = ctx.createBufferSource();
        click.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3400, now);
        bp.Q.setValueAtTime(2.6, now);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.11, now);
        cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.022);
        click.connect(bp).connect(cg).connect(out);
        click.start(now);
        click.stop(now + 0.026);
      }
    } else {
      // Visceral flesh low-mid thud (215 -> 76 Hz, 55ms) + short 1100Hz snap (22ms)
      const thud = ctx.createOscillator();
      const tg = ctx.createGain();
      const clipper = this.createSoftClipper(ctx);
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(215, now);
      thud.frequency.exponentialRampToValueAtTime(76, now + 0.055);
      tg.gain.setValueAtTime(0.135, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.058);
      thud.connect(tg).connect(clipper).connect(out);
      thud.start(now);
      thud.stop(now + 0.065);

      if (this.noiseBuf) {
        const snap = ctx.createBufferSource();
        snap.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1100, now);
        bp.Q.setValueAtTime(1.5, now);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.1, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
        snap.connect(bp).connect(sg).connect(out);
        snap.start(now);
        snap.stop(now + 0.026);
      }
    }

    if (isCrit) {
      const spark = ctx.createOscillator();
      const spg = ctx.createGain();
      spark.type = 'sine';
      spark.frequency.setValueAtTime(2400, now);
      spark.frequency.exponentialRampToValueAtTime(2950, now + 0.095);
      spg.gain.setValueAtTime(0.09, now);
      spg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      spark.connect(spg).connect(out);
      spark.start(now);
      spark.stop(now + 0.12);
    }
  }

  /** V8 Upgraded Layer Break: Shield glass shatter / Armor heavy metal crunch / Flesh deep finisher thump */
  public playLayerBreak(layer: 'shield' | 'armor' | 'flesh'): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (layer === 'shield') {
      const sweep = ctx.createOscillator();
      const sweepLp = this.createWarmLowpass(ctx, 2900, 460, 0.22, now, 1.2);
      const sg = ctx.createGain();
      sweep.type = 'sawtooth';
      sweep.frequency.setValueAtTime(1420, now);
      sweep.frequency.exponentialRampToValueAtTime(210, now + 0.22);
      sg.gain.setValueAtTime(0.13, now);
      sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      sweep.connect(sweepLp).connect(sg).connect(out);
      this.tapSfxReverb(ctx, sg, 0.2, now);
      sweep.start(now);
      sweep.stop(now + 0.25);

      if (this.noiseBuf) {
        const glass = ctx.createBufferSource();
        glass.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(2800, now);
        hp.frequency.exponentialRampToValueAtTime(1400, now + 0.24);
        const gg = ctx.createGain();
        gg.gain.setValueAtTime(0.19, now);
        gg.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
        glass.connect(hp).connect(gg).connect(out);
        this.tapSfxReverb(ctx, gg, 0.18, now);
        glass.start(now);
        glass.stop(now + 0.26);
      }
      [2950, 3780].forEach((hz, idx) => {
        const shard = ctx.createOscillator();
        const shg = ctx.createGain();
        shard.type = 'sine';
        const t0 = now + idx * 0.022;
        shard.frequency.setValueAtTime(hz, t0);
        shard.frequency.exponentialRampToValueAtTime(hz * 0.72, t0 + 0.1);
        shg.gain.setValueAtTime(0.07, t0);
        shg.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.11);
        shard.connect(shg).connect(out);
        shard.start(t0);
        shard.stop(t0 + 0.12);
      });
      return;
    }

    if (layer === 'armor') {
      const clipper = this.createSoftClipper(ctx);
      const clangLp = this.createWarmLowpass(ctx, 1850, 280, 0.22, now, 1.1);
      const clang = ctx.createOscillator();
      const cg = ctx.createGain();
      clang.type = this.sfxProfile === 'classic' ? 'square' : 'triangle';
      clang.frequency.setValueAtTime(this.sfxProfile === 'classic' ? 510 : 460, now);
      clang.frequency.exponentialRampToValueAtTime(this.sfxProfile === 'classic' ? 78 : 74, now + 0.21);
      cg.gain.setValueAtTime(this.sfxProfile === 'classic' ? 0.14 : 0.2, now);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.23);
      clang.connect(clangLp).connect(cg).connect(clipper).connect(out);
      this.tapSfxReverb(ctx, cg, 0.22, now);
      clang.start(now);
      clang.stop(now + 0.24);

      const overtone = ctx.createOscillator();
      const og = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(1640, now);
      overtone.frequency.exponentialRampToValueAtTime(740, now + 0.15);
      og.gain.setValueAtTime(0.095, now);
      og.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
      overtone.connect(og).connect(out);
      overtone.start(now);
      overtone.stop(now + 0.17);

      if (this.noiseBuf) {
        const crunch = ctx.createBufferSource();
        crunch.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1250, now);
        bp.frequency.exponentialRampToValueAtTime(380, now + 0.2);
        bp.Q.setValueAtTime(1.4, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.21, now);
        ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
        crunch.connect(bp).connect(ng).connect(out);
        this.tapSfxReverb(ctx, ng, 0.18, now);
        crunch.start(now);
        crunch.stop(now + 0.23);
      }
      return;
    }

    // Flesh deep finisher thump
    const clipper = this.createSoftClipper(ctx);
    const thump = ctx.createOscillator();
    const fg = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(205, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.2);
    fg.gain.setValueAtTime(0.2, now);
    fg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    thump.connect(fg).connect(clipper).connect(out);
    thump.start(now);
    thump.stop(now + 0.23);

    if (this.noiseBuf) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.Q.setValueAtTime(1.2, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.12, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      snap.connect(bp).connect(ng).connect(out);
      snap.start(now);
      snap.stop(now + 0.06);
    }
  }

  public playSlideDash(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(850, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    src.connect(filter).connect(g).connect(out);
    src.start(now);
    src.stop(now + 0.18);
  }

  public playJump(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.08);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Crisp tactile weapon pullout & bolt-settle foley (zero raw square waves) */
  public playSwap(isSidearm = false): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Soft holster-cloth brush
    if (this.noiseBuf) {
      const brush = ctx.createBufferSource();
      brush.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isSidearm ? 1680 : 1120, now);
      bp.frequency.exponentialRampToValueAtTime(isSidearm ? 2600 : 1850, now + 0.065);
      bp.Q.setValueAtTime(1.8, now);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.055, now + 0.01);
      bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
      brush.connect(bp).connect(bg).connect(out);
      brush.start(now);
      brush.stop(now + 0.085);
    }

    // Two-stage mechanical receiver seat + crisp latch clack
    const cues = isSidearm
      ? [
          { t: 0.0, f0: 980, f1: 1520, dur: 0.032, amp: 0.048, type: 'triangle' as const },
          { t: 0.048, f0: 2180, f1: 1460, dur: 0.04, amp: 0.058, type: 'sine' as const },
        ]
      : [
          { t: 0.0, f0: 620, f1: 980, dur: 0.042, amp: 0.052, type: 'triangle' as const },
          { t: 0.062, f0: 1620, f1: 1080, dur: 0.048, amp: 0.062, type: 'triangle' as const },
        ];
    for (const c of cues) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t0 = now + c.t;
      osc.type = c.type;
      osc.frequency.setValueAtTime(this.clampHz(c.f0), t0);
      osc.frequency.exponentialRampToValueAtTime(this.clampHz(c.f1), t0 + c.dur);
      g.gain.setValueAtTime(0.0008, t0);
      g.gain.linearRampToValueAtTime(c.amp, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + c.dur + 0.01);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + c.dur + 0.018);
    }
  }

  /** V11.5.1 CS/Valorant rapid 3-1 quick-switch dry bolt/receiver tick-clack (non-fatiguing on rapid spam) */
  public playQuickSwitchTick(
    isSidearm = false,
    phase: 'tuck' | 'snap' = 'snap',
    streak = 0
  ): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const lift = 1 + Math.min(streak, 6) * 0.025;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = phase === 'snap' ? 'triangle' : 'sine';
    const base0 = phase === 'snap' ? (isSidearm ? 2350 : 1780) : isSidearm ? 1320 : 960;
    const base1 = phase === 'snap' ? (isSidearm ? 1560 : 1140) : isSidearm ? 880 : 620;
    const dur = phase === 'snap' ? 0.036 : 0.024;
    const amp = phase === 'snap' ? 0.062 : 0.036;
    osc.frequency.setValueAtTime(this.clampHz(base0 * lift), now);
    osc.frequency.exponentialRampToValueAtTime(this.clampHz(base1 * lift), now + dur);
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.008);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.014);

    if (phase === 'snap' && this.noiseBuf) {
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(this.clampHz((isSidearm ? 3400 : 2700) * lift), now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.055, now + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);
      click.connect(hp).connect(ng).connect(out);
      click.start(now);
      click.stop(now + 0.024);
    }
  }

  /** V13.2: Tactile Mechanical Reload (mag release/seat foley + real CC0 AR-15 steel charging-handle rack; classic arcade cue in 'classic' mode) */
  public playReload(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (this.sfxProfile === 'classic') {
      [
        { t: 0, a: 450, b: 240 },
        { t: 0.24, a: 780, b: 1120 },
      ].forEach((c) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(c.a, now + c.t);
        osc.frequency.exponentialRampToValueAtTime(c.b, now + c.t + 0.045);
        g.gain.setValueAtTime(0.065, now + c.t);
        g.gain.exponentialRampToValueAtTime(0.001, now + c.t + 0.05);
        osc.connect(g).connect(out);
        osc.start(now + c.t);
        osc.stop(now + c.t + 0.055);
      });
      return;
    }

    // Stage 1 (t = 0.00s): Polymer/steel mag latch release + mag slide-out brush
    if (this.noiseBuf) {
      const magOut = ctx.createBufferSource();
      magOut.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650, now);
      bp.frequency.exponentialRampToValueAtTime(780, now + 0.065);
      bp.Q.setValueAtTime(2.0, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
      magOut.connect(bp).connect(g).connect(out);
      magOut.start(now);
      magOut.stop(now + 0.085);
    }
    const latch = ctx.createOscillator();
    const lg = ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(1180, now);
    latch.frequency.exponentialRampToValueAtTime(520, now + 0.032);
    lg.gain.setValueAtTime(0.09, now);
    lg.gain.exponentialRampToValueAtTime(0.0008, now + 0.038);
    latch.connect(lg).connect(out);
    latch.start(now);
    latch.stop(now + 0.045);

    // Stage 2 (t = 0.14s): Fresh mag slap-seat thump + steel lock click
    const tSeat = now + 0.14;
    const seat = ctx.createOscillator();
    const sg = ctx.createGain();
    seat.type = 'triangle';
    seat.frequency.setValueAtTime(220, tSeat);
    seat.frequency.exponentialRampToValueAtTime(78, tSeat + 0.055);
    sg.gain.setValueAtTime(0.18, tSeat);
    sg.gain.exponentialRampToValueAtTime(0.0008, tSeat + 0.062);
    seat.connect(sg).connect(out);
    seat.start(tSeat);
    seat.stop(tSeat + 0.07);

    // Stage 3 (t = 0.24s): Real CC0 AR-15 charging-handle pull & bolt slam (with steel procedural fallback)
    const cachedRack = this.gunSfxBuffers.reloadRifle;
    if (cachedRack) {
      const tRack = now + 0.24;
      const src = ctx.createBufferSource();
      src.buffer = cachedRack;
      src.playbackRate.setValueAtTime(0.97 + Math.random() * 0.06, tRack);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.56, tRack);
      src.connect(rg).connect(out);
      this.tapSfxReverb(ctx, rg, 0.12, tRack);
      src.start(tRack);
      return;
    }

    void this.decodeGunSfxBuffer(ctx, 'reloadRifle');
    if (this.noiseBuf) {
      [
        { off: 0.25, f0: 2150, f1: 1250, dur: 0.055, amp: 0.14 },
        { off: 0.36, f0: 2750, f1: 1450, dur: 0.048, amp: 0.18 },
      ].forEach((c) => {
        const t0 = now + c.off;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf!;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(c.f0, t0);
        bp.frequency.exponentialRampToValueAtTime(c.f1, t0 + c.dur);
        bp.Q.setValueAtTime(2.6, t0);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, t0);
        ng.gain.linearRampToValueAtTime(c.amp, t0 + 0.003);
        ng.gain.exponentialRampToValueAtTime(0.0008, t0 + c.dur);
        src.connect(bp).connect(ng).connect(out);
        src.start(t0);
        src.stop(t0 + c.dur + 0.01);
      });
    }
  }

  public playNova(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const clipper = this.createSoftClipper(ctx);
    const lp = this.createWarmLowpass(ctx, 1380, 120, 0.46, now, 1.1);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.48);
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.5);
    osc.connect(lp).connect(g).connect(clipper).connect(out);
    this.tapSfxReverb(ctx, g, 0.24, now);
    osc.start(now);
    osc.stop(now + 0.52);

    if (this.noiseBuf) {
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuf;
      const nLp = this.createWarmLowpass(ctx, 2200, 240, 0.36, now, 0.85);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
      burst.connect(nLp).connect(ng).connect(out);
      this.tapSfxReverb(ctx, ng, 0.22, now);
      burst.start(now);
      burst.stop(now + 0.4);
    }
  }

  public playLootDrop(rarity: RarityId): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const isHigh = rarity === 'legendary' || rarity === 'pearl' || rarity === 'seraph';
    const notes = isHigh ? [440, 554.37, 659.25, 880, 1108.7] : [523.25, 659.25];
    notes.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = isHigh ? 'triangle' : 'sine';
      const t0 = now + i * 0.04;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(isHigh ? 0.095 : 0.05, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + (isHigh ? 0.52 : 0.22));
      osc.connect(g).connect(out);
      if (isHigh) this.tapSfxReverb(ctx, g, 0.22, t0);
      osc.start(t0);
      osc.stop(t0 + (isHigh ? 0.55 : 0.24));
    });
  }

  public playSecondWind(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const warmLp = this.createWarmLowpass(ctx, 2800, 1200, 0.55, now, 0.8);
    warmLp.connect(out);
    this.tapSfxReverb(ctx, warmLp, 0.24, now);
    [330, 440, 554.37, 659.25, 880].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx >= 3 ? 'triangle' : 'sawtooth';
      const t0 = now + idx * 0.05;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.088, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.42);
      osc.connect(g).connect(warmLp);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
  }

  /** V13.2: Visceral filtered hurt impact (classic square/sawtooth cue in 'classic' mode) */
  public playPlayerHurt(shieldHit: boolean): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    if (this.sfxProfile === 'classic') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = shieldHit ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(shieldHit ? 480 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(shieldHit ? 140 : 65, now + 0.14);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }
    const clipper = this.createSoftClipper(ctx);
    if (shieldHit) {
      const lp = this.createWarmLowpass(ctx, 1950, 380, 0.15, now, 1.3);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(130, now + 0.14);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);
      osc.connect(lp).connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.16);

      if (this.noiseBuf) {
        const zap = ctx.createBufferSource();
        zap.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2800, now);
        bp.Q.setValueAtTime(2.0, now);
        const zg = ctx.createGain();
        zg.gain.setValueAtTime(0.09, now);
        zg.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
        zap.connect(bp).connect(zg).connect(out);
        zap.start(now);
        zap.stop(now + 0.052);
      }
      return;
    }

    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(44, now + 0.14);
    tg.gain.setValueAtTime(0.24, now);
    tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.155);
    thud.connect(tg).connect(clipper).connect(out);
    thud.start(now);
    thud.stop(now + 0.17);

    if (this.noiseBuf) {
      const hit = ctx.createBufferSource();
      hit.buffer = this.noiseBuf;
      const lp = this.createWarmLowpass(ctx, 680, 180, 0.1, now, 0.9);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.18, now);
      hg.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
      hit.connect(lp).connect(hg).connect(out);
      hit.start(now);
      hit.stop(now + 0.12);
    }
  }

  /**
   * V11.5+ 6-Skin Signature Knife Draw SFX (zero harsh square waves — crisp tactile metallic/air/crystal foley)
   * V13：style='snap'（枪→刀快拔）= 0ms 甩出瞬态 + 20ms 起风声 + lockSec 处咬合重音，与画面咬合同帧；
   *      style='toss'（换皮展示）= 原拔刀音色 + 传入 lockSec 时在落手帧补一记接刀咬合音。
   *      variant=1：整体音高 ×1.06、风声扫频方向反转，连切不重复。
   */
  public playKnifeDraw(
    skin?: KnifeSkinId,
    variant: 0 | 1 = 0,
    style: 'snap' | 'toss' = 'toss',
    lockSec?: number
  ): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const s: KnifeSkinId = skin ?? 'butterfly';
    const pm = variant === 1 ? 1.06 : 1;
    const L = Math.min(4.0, Math.max(0.05, lockSec ?? 0.15));

    // Fade out any overlapping prior draw sequence so rapid 3-1 or skin swaps never stack audio tails
    this.fadeOutActiveKnifeDraw(now);
    const drawBus = ctx.createGain();
    drawBus.gain.setValueAtTime(1.0, now);
    drawBus.connect(out);
    this.activeKnifeDrawGain = drawBus;

    // V13.4 Realistic CC0 Cold-Steel Draw-Only Foley (crisp steel unsheathe/flip at t=0, silent spin — zero noisy whooshes)
    if (
      this.sfxProfile === 'realistic' &&
      this.knifeSfxBuffers.drawSteel &&
      this.knifeSfxBuffers.latch
    ) {
      const rp = variant === 1 ? 1.04 : 0.985;
      const playReal = (
        key: KnifeCc0SfxKey,
        tOff: number,
        gainVal: number,
        rate = 1.0,
        reverbAmt = 0.16
      ) => {
        this.playKnifeSample(ctx, drawBus, key, now, tOff, gainVal, rate * rp, reverbAmt);
      };

      if (s === 'butterfly') {
        playReal('clack', 0.0, 0.46, 1.04, 0.15);
        playReal('latch', 0.055, 0.44, 1.08, 0.16);
      } else if (s === 'karambit') {
        playReal('drawSteel', 0.0, 0.48, 1.1, 0.16);
        playReal('latch', 0.06, 0.28, 1.15, 0.14);
      } else if (s === 'katana') {
        playReal('latch', 0.0, 0.26, 0.84, 0.14);
        playReal('unsheathe', 0.012, 0.56, 0.98, 0.22);
      } else if (s === 'phase') {
        playReal('drawSteel', 0.0, 0.4, 1.14, 0.16);
        playReal('bladeZing', 0.015, 0.36, 1.16, 0.2);
      } else if (s === 'kunai') {
        playReal('drawSteel', 0.0, 0.46, 1.2, 0.15);
        playReal('clack', 0.045, 0.34, 1.24, 0.14);
      } else {
        playReal('unsheathe', 0.0, 0.54, 0.76, 0.22);
      }
      return;
    }

    const playTone = (
      tOff: number,
      f0: number,
      f1: number,
      dur: number,
      amp: number,
      type: 'sine' | 'triangle' = 'triangle',
      attack = 0.004
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t0 = now + tOff;
      osc.type = type;
      osc.frequency.setValueAtTime(this.clampHz(f0 * pm), t0);
      osc.frequency.exponentialRampToValueAtTime(this.clampHz(f1 * pm), t0 + dur);
      g.gain.setValueAtTime(0.0008, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + Math.min(attack, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur + 0.015);
      osc.connect(g).connect(drawBus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.025);
    };

    const playFilteredAir = (
      tOff: number,
      f0: number,
      f1: number,
      q: number,
      dur: number,
      amp: number,
      filterType: 'bandpass' | 'highpass' = 'bandpass'
    ) => {
      if (!this.noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      const t0 = now + tOff;
      flt.frequency.setValueAtTime(this.clampHz(f0 * pm), t0);
      flt.frequency.exponentialRampToValueAtTime(this.clampHz(f1 * pm), t0 + dur);
      flt.Q.setValueAtTime(q, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + Math.min(0.012, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur + 0.012);
      src.connect(flt).connect(g).connect(drawBus);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    };

    /** 风声：variant 0 低→高，variant 1 高→低（镜像甩刀方向） */
    const whoosh = (tOff: number, fLo: number, fHi: number, q: number, dur: number, amp: number) => {
      if (variant === 1) playFilteredAir(tOff, fHi, fLo, q, dur, amp, 'bandpass');
      else playFilteredAir(tOff, fLo, fHi, q, dur, amp, 'bandpass');
    };

    /** 咬合重音：与画面 lockSec 咬合帧对齐；k 为增益系数 */
    const lockAccent = (tL: number, k: number) => {
      switch (s) {
        case 'butterfly':
          playTone(tL - 0.045, 2120, 2460, 0.03, 0.06 * k, 'triangle', 0.002);
          playTone(tL, 2560, 3920, 0.075, 0.1 * k, 'triangle', 0.002);
          playTone(tL, 3900, 4220, 0.06, 0.055 * k, 'sine', 0.002);
          playTone(tL, 1180, 620, 0.045, 0.075 * k, 'triangle', 0.002);
          playFilteredAir(tL, 4650, 3300, 3.2, 0.02, 0.085 * k, 'highpass');
          break;
        case 'karambit':
          playTone(tL, 2640, 3520, 0.13, 0.086 * k, 'sine', 0.003);
          playTone(tL + 0.005, 3960, 4680, 0.1, 0.05 * k, 'triangle', 0.002);
          playTone(tL, 1320, 760, 0.035, 0.06 * k, 'triangle', 0.002);
          playFilteredAir(tL, 4200, 2600, 3.8, 0.02, 0.08 * k, 'highpass');
          break;
        case 'katana':
          // 阔合入位：短促刃根咬合 + 钢音余韵
          playTone(tL, 1420, 820, 0.035, 0.075 * k, 'triangle', 0.002);
          playTone(tL, 1960, 2120, 0.22, 0.062 * k, 'sine', 0.006);
          playTone(tL + 0.006, 2940, 3160, 0.19, 0.048 * k, 'triangle', 0.006);
          playFilteredAir(tL, 5200, 3600, 3.0, 0.02, 0.07 * k, 'highpass');
          break;
        case 'phase':
          [1318.5, 1760, 2637].forEach((hz, idx) => {
            playTone(tL + idx * 0.012, hz, hz * 1.04, 0.16, 0.064 * k, idx % 2 === 0 ? 'sine' : 'triangle', 0.004);
          });
          playTone(tL, 330, 220, 0.12, 0.07 * k, 'sine', 0.004);
          playFilteredAir(tL, 5600, 3800, 2.6, 0.03, 0.07 * k, 'highpass');
          break;
        case 'kunai':
          playTone(tL, 2860, 3420, 0.065, 0.09 * k, 'triangle', 0.002);
          playTone(tL + 0.002, 4320, 4960, 0.055, 0.055 * k, 'sine', 0.002);
          playFilteredAir(tL, 4400, 2800, 2.5, 0.018, 0.085 * k, 'highpass');
          break;
        default:
          // 战镰：沉重柄咬合 + 钢弧轻鸣
          playTone(tL, 486, 288, 0.13, 0.085 * k, 'triangle', 0.003);
          playTone(tL, 1740, 2180, 0.15, 0.064 * k, 'sine', 0.006);
          playFilteredAir(tL, 3600, 1800, 2.4, 0.03, 0.08 * k, 'highpass');
          break;
      }
    };

    if (style === 'snap') {
      // 复古模式快拔：仅保留 0ms 切刀瞬态与极短出刃音效（转刀过程静音不吵）
      const shortDur = Math.min(0.16, Math.max(0.06, L - 0.01));
      switch (s) {
        case 'butterfly':
          playTone(0, 1900, 2200, 0.03, 0.07, 'triangle', 0.002);
          playFilteredAir(0, 3600, 2600, 3.2, 0.016, 0.07, 'bandpass');
          break;
        case 'karambit':
          playTone(0, 3200, 3500, 0.03, 0.05, 'sine', 0.002);
          whoosh(0.015, 1100, 3200, 2.8, shortDur, 0.08);
          break;
        case 'katana':
          playTone(0, 940, 580, 0.028, 0.068, 'triangle', 0.002);
          whoosh(0.015, 2350, 5400, 6.2, shortDur + 0.03, 0.1);
          break;
        case 'phase':
          playTone(0, 220, 330, 0.12, 0.065, 'sine', 0.008);
          whoosh(0.015, 1650, 4400, 3.4, shortDur, 0.08);
          break;
        case 'kunai':
          whoosh(0, 2100, 3400, 4.4, 0.06, 0.08);
          playTone(0, 1480, 2240, 0.05, 0.046, 'sine', 0.003);
          break;
        default: {
          const clipper = this.createSoftClipper(ctx);
          const thrum = ctx.createOscillator();
          const tg = ctx.createGain();
          thrum.type = 'triangle';
          thrum.frequency.setValueAtTime(this.clampHz(242 * pm), now);
          thrum.frequency.exponentialRampToValueAtTime(this.clampHz(126 * pm), now + 0.22);
          tg.gain.setValueAtTime(0.001, now);
          tg.gain.linearRampToValueAtTime(0.11, now + 0.014);
          tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
          thrum.connect(tg).connect(clipper).connect(drawBus);
          thrum.start(now);
          thrum.stop(now + 0.26);
          whoosh(0.012, 940, 2650, 2.3, shortDur, 0.1);
          break;
        }
      }
      lockAccent(Math.min(0.14, L), 0.75);
      return;
    }

    if (s === 'butterfly') {
      // Crisp double-handle metallic clack-clack-LOCK (t = 0, 0.065, 0.14)
      const clicks = [
        { t: 0.0, fA: 1720, fB: 2880, dur: 0.036, amp: 0.072, nFreq: 3600 },
        { t: 0.065, fA: 2120, fB: 3480, dur: 0.04, amp: 0.078, nFreq: 4200 },
        { t: 0.14, fA: 2560, fB: 3920, dur: 0.085, amp: 0.095, nFreq: 4650 },
      ];
      for (const c of clicks) {
        playTone(c.t, c.fA, c.fA * 1.16, c.dur, c.amp, 'triangle', 0.002);
        playTone(c.t, c.fB, c.fB * 1.08, c.dur * 0.9, c.amp * 0.62, 'sine', 0.002);
        playFilteredAir(c.t, c.nFreq, c.nFreq * 0.72, 3.2, 0.018, 0.08, 'bandpass');
      }
      // Solid tang lock-in low metallic seat click at t = 0.14
      playTone(0.14, 1180, 620, 0.042, 0.07, 'triangle', 0.002);
    } else if (s === 'karambit') {
      // Silky bandpass air-spin whoosh + razor ring-catch chime
      playFilteredAir(0.0, 1120, 3150, 2.8, 0.11, 0.11, 'bandpass');
      playFilteredAir(0.09, 2950, 1380, 2.6, 0.11, 0.09, 'bandpass');
      playTone(0.125, 2640, 3520, 0.145, 0.082, 'sine', 0.004);
      playTone(0.132, 3960, 4680, 0.11, 0.052, 'triangle', 0.003);
      playFilteredAir(0.125, 4200, 2600, 3.8, 0.022, 0.075, 'highpass');
    } else if (s === 'katana') {
      // Subtle saya hilt release click + iconic long steel unsheathe 'shing~' harmonic sweep
      playTone(0.0, 940, 580, 0.028, 0.068, 'triangle', 0.002);
      playFilteredAir(0.022, 2350, 5400, 6.2, 0.28, 0.125, 'bandpass');
      playTone(0.025, 1960, 2120, 0.3, 0.068, 'sine', 0.014);
      playTone(0.032, 2940, 3160, 0.27, 0.055, 'triangle', 0.016);
      playTone(0.042, 4180, 4460, 0.22, 0.038, 'sine', 0.018);
    } else if (s === 'phase') {
      // Ascending crystal-prism phase-lock chord + airy pulse
      playFilteredAir(0.0, 1650, 4400, 3.4, 0.19, 0.095, 'bandpass');
      playTone(0.0, 220, 330, 0.22, 0.075, 'sine', 0.015);
      [880, 1318.5, 1760, 2637].forEach((hz, idx) => {
        playTone(idx * 0.036, hz, hz * 1.05, 0.18, idx === 3 ? 0.06 : 0.072, idx % 2 === 0 ? 'sine' : 'triangle', 0.006);
      });
    } else if (s === 'kunai') {
      // Rapid triple whistle-whip spin + crisp metal catch tick
      [
        { t: 0.0, f0: 2100, f1: 3400, t0: 1480, t1: 2240 },
        { t: 0.06, f0: 2520, f1: 3920, t0: 1840, t1: 2720 },
        { t: 0.12, f0: 2940, f1: 4450, t0: 2220, t1: 3180 },
      ].forEach((w) => {
        playFilteredAir(w.t, w.f0, w.f1, 4.4, 0.062, 0.095, 'bandpass');
        playTone(w.t, w.t0, w.t1, 0.055, 0.048, 'sine', 0.004);
      });
      // Sharp shinobi ring-catch tick at t = 0.19
      playTone(0.19, 2860, 3420, 0.07, 0.088, 'triangle', 0.002);
      playTone(0.192, 4320, 4960, 0.06, 0.055, 'sine', 0.002);
      playFilteredAir(0.19, 4400, 2800, 2.5, 0.018, 0.085, 'highpass');
    } else {
      // Scythe: deep resonant war-blade metallic thrum + sharp crescent hiss
      const clipper = this.createSoftClipper(ctx);
      const thrum = ctx.createOscillator();
      const tg = ctx.createGain();
      thrum.type = 'triangle';
      thrum.frequency.setValueAtTime(242, now);
      thrum.frequency.exponentialRampToValueAtTime(126, now + 0.25);
      tg.gain.setValueAtTime(0.001, now);
      tg.gain.linearRampToValueAtTime(0.14, now + 0.016);
      tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.27);
      thrum.connect(tg).connect(clipper).connect(out);
      thrum.start(now);
      thrum.stop(now + 0.29);

      playTone(0.01, 486, 288, 0.24, 0.072, 'triangle', 0.01);
      playFilteredAir(0.015, 2650, 940, 2.3, 0.22, 0.135, 'bandpass');
      playTone(0.105, 1740, 2180, 0.19, 0.068, 'sine', 0.008);
    }
  }

  /** Whoosh + blade ring for light 3-hit combo slash / heavy stab */
  public playKnifeSwing(heavy: boolean, _skin?: KnifeSkinId, comboStep: 0 | 1 | 2 = 0): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const stepLift = comboStep === 2 ? 0.86 : comboStep === 1 ? 1.12 : 1.0;

    // Immediately cancel any lingering draw-spin foley when attacking mid-draw
    this.fadeOutActiveKnifeDraw(now);

    // V13.4 Realistic CC0 blade slice & heavy air-cut foley
    if (
      this.sfxProfile === 'realistic' &&
      this.knifeSfxBuffers.slice &&
      this.knifeSfxBuffers.swishHeavy &&
      this.knifeSfxBuffers.swishFast
    ) {
      if (heavy) {
        this.playKnifeSample(ctx, out, 'swishHeavy', now, 0, 0.66, 0.82 * stepLift, 0.2);
        this.playKnifeSample(ctx, out, 'slice', now, 0.008, 0.54, 0.86 * stepLift, 0.18);
        this.playKnifeSample(ctx, out, 'bladeZing', now, 0.015, 0.22, 0.9 * stepLift, 0.2);
      } else {
        this.playKnifeSample(ctx, out, 'swishFast', now, 0, 0.46, 1.08 * stepLift, 0.14);
        this.playKnifeSample(ctx, out, 'slice', now, 0.004, 0.48, 1.04 * stepLift, 0.16);
      }
      return;
    }

    if (!this.noiseBuf) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseF0 = (heavy ? 1850 : 2500) * stepLift;
    const baseF1 = (heavy ? 360 : 680) * stepLift;
    const wDur = heavy ? 0.18 : 0.11;
    filter.frequency.setValueAtTime(this.clampHz(baseF0), now);
    filter.frequency.exponentialRampToValueAtTime(this.clampHz(baseF1), now + wDur);
    filter.Q.setValueAtTime(2.2, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(heavy ? 0.22 : 0.135, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + wDur + 0.02);
    src.connect(filter).connect(ng).connect(out);
    src.start(now);
    src.stop(now + wDur + 0.04);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.clampHz((heavy ? 1120 : 1620) * stepLift), now);
    osc.frequency.exponentialRampToValueAtTime(this.clampHz((heavy ? 240 : 420) * stepLift), now + wDur);
    og.gain.setValueAtTime(heavy ? 0.095 : 0.055, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + wDur + 0.015);
    osc.connect(og).connect(out);
    osc.start(now);
    osc.stop(now + wDur + 0.03);
  }

  /**
   * V11.5 Multi-Cue Inspect Foley: 6 bespoke knife skin trick rhythms, Western revolver cylinder
   * ratchet + barrel spin for sidearms, crisp rifle handling clicks, and musical chain-pitch lift.
   */
  public playInspect(
    isKnife: boolean,
    skin?: KnifeSkinId,
    isSidearm?: boolean,
    chainCount?: number
  ): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const chain = Math.max(0, Math.min(6, chainCount ?? 0));
    const lift = Math.pow(2, (chain * 1.15) / 12);
    const energy = 1 + Math.min(0.22, chain * 0.055);

    const tone = (
      tOff: number,
      f0: number,
      f1: number,
      dur: number,
      amp: number,
      type: 'sine' | 'triangle' = 'triangle',
      attack = 0.004
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t0 = now + tOff;
      osc.type = type;
      osc.frequency.setValueAtTime(this.clampHz(f0 * lift), t0);
      osc.frequency.exponentialRampToValueAtTime(this.clampHz(f1 * lift), t0 + dur);
      g.gain.setValueAtTime(0.0008, t0);
      g.gain.linearRampToValueAtTime(Math.min(0.16, amp * energy), t0 + Math.min(attack, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur + 0.015);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + dur + 0.025);
    };

    const air = (
      tOff: number,
      f0: number,
      f1: number,
      q: number,
      dur: number,
      amp: number,
      filterType: 'bandpass' | 'highpass' = 'bandpass'
    ) => {
      if (!this.noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      const t0 = now + tOff;
      flt.frequency.setValueAtTime(this.clampHz(f0 * Math.min(1.25, lift)), t0);
      flt.frequency.exponentialRampToValueAtTime(this.clampHz(f1 * Math.min(1.25, lift)), t0 + dur);
      flt.Q.setValueAtTime(q, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, t0);
      g.gain.linearRampToValueAtTime(Math.min(0.16, amp * energy), t0 + Math.min(0.01, dur * 0.28));
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur + 0.012);
      src.connect(flt).connect(g).connect(out);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    };

    if (isKnife) {
      const s: KnifeSkinId = skin ?? 'butterfly';
      if (s === 'butterfly') {
        // Rhythmic balisong double-flip ticks + crisp lock ring
        const beats = chain > 0 ? [0.0, 0.085, 0.17, 0.27, 0.39] : [0.0, 0.11, 0.26, 0.41];
        beats.forEach((t, idx) => {
          const base = 1620 + idx * 240;
          tone(t, base, base * 1.18, 0.042, 0.068, 'triangle', 0.002);
          tone(t, base * 1.68, base * 1.82, 0.036, 0.042, 'sine', 0.002);
          air(t, 3400 + idx * 260, 2200, 3.2, 0.018, 0.068, 'bandpass');
        });
        air(0.08, 1500, 2900, 2.5, 0.16, 0.065, 'bandpass');
      } else if (s === 'karambit') {
        // Silky continuous ring-whirl air pulses + cryo shimmer pings
        const pulses = chain > 0 ? [0.0, 0.12, 0.24, 0.36] : [0.02, 0.18, 0.34];
        pulses.forEach((t, idx) => {
          air(t, 1250 + idx * 220, 2950 + idx * 180, 3.0, 0.11, 0.085, 'bandpass');
          tone(t + 0.05, 2280 + idx * 280, 2960 + idx * 240, 0.085, 0.052, 'sine', 0.005);
        });
      } else if (s === 'katana') {
        // Ceremonial steel singing shimmer + diagonal air glides + tsuba chime
        air(0.05, 2100, 4200, 5.2, 0.18, 0.085, 'bandpass');
        air(0.27, 3600, 1900, 4.4, 0.16, 0.072, 'bandpass');
        tone(0.04, 1480, 1560, 0.34, 0.058, 'sine', 0.018);
        tone(0.06, 2220, 2360, 0.3, 0.048, 'triangle', 0.016);
        tone(0.28, 3120, 3540, 0.16, 0.05, 'sine', 0.006);
      } else if (s === 'phase') {
        // Ethereal hovering harmonic crystal arpeggio + magnetic levitation hum
        tone(0.0, 220, 276, 0.38, 0.065, 'sine', 0.02);
        const notes = chain > 0 ? [659.25, 987.77, 1318.5, 1760, 2217.5] : [659.25, 987.77, 1318.5, 1975.5];
        notes.forEach((hz, idx) => {
          tone(idx * 0.075, hz, hz * 1.06, 0.19, 0.058, idx % 2 === 0 ? 'sine' : 'triangle', 0.008);
        });
        air(0.04, 1800, 3900, 3.6, 0.24, 0.06, 'bandpass');
      } else if (s === 'kunai') {
        // Brisk shinobi ring-whip whistles + aerial toss shimmer + sharp catch tick
        const whips = chain > 0 ? [0.0, 0.075, 0.15, 0.225, 0.30] : [0.0, 0.09, 0.18, 0.27];
        whips.forEach((t, idx) => {
          air(t, 2000 + idx * 280, 3600 + idx * 240, 4.5, 0.068, 0.088, 'bandpass');
          tone(t, 1520 + idx * 220, 2380 + idx * 200, 0.055, 0.045, 'sine', 0.004);
        });
        tone(0.35, 2940, 3780, 0.09, 0.072, 'triangle', 0.003);
        air(0.35, 4200, 2600, 3.0, 0.02, 0.07, 'highpass');
      } else {
        // Scythe: sweeping low-mid crescent air-arc whooshes + resonant crimson war-steel ring
        air(0.02, 2200, 860, 2.2, 0.18, 0.105, 'bandpass');
        air(0.24, 1050, 2500, 2.4, 0.18, 0.095, 'bandpass');
        tone(0.03, 280, 175, 0.22, 0.075, 'triangle', 0.01);
        tone(0.11, 660, 700, 0.28, 0.062, 'triangle', 0.01);
        tone(0.15, 1320, 1410, 0.24, 0.052, 'sine', 0.01);
        tone(0.26, 1980, 2240, 0.18, 0.048, 'sine', 0.006);
      }
      return;
    }

    if (isSidearm) {
      // Western Revolver Spin Inspect: tactile 5-click cylinder ratchet + spin whoosh + crisp lock-in!
      const ratchetCount = chain > 0 ? 7 : 5;
      const ratchetStep = chain > 0 ? 0.036 : 0.044;
      for (let i = 0; i < ratchetCount; i++) {
        const t = i * ratchetStep;
        const hz = 2080 + i * 115;
        tone(t, hz, hz * 0.78, 0.022, 0.062, 'triangle', 0.0015);
        air(t, 3600 + i * 160, 2400, 3.6, 0.014, 0.065, 'bandpass');
      }
      // Barrel trigger-guard spin air-whoosh
      air(0.02, 960, 2480, 2.4, 0.16, 0.095, 'bandpass');
      air(0.16, 2320, 1080, 2.4, 0.16, 0.082, 'bandpass');
      if (chain > 0) {
        air(0.26, 1240, 2950, 2.8, 0.12, 0.088, 'bandpass');
      }
      // Decisive cylinder/hammer seat lock-in
      const lockT = chain > 0 ? 0.36 : 0.32;
      tone(lockT, 940, 1460, 0.055, 0.082, 'triangle', 0.002);
      tone(lockT + 0.01, 2680, 3240, 0.075, 0.052, 'sine', 0.002);
      air(lockT, 4100, 2500, 2.8, 0.02, 0.075, 'highpass');
      return;
    }

    // Primary Rifle Inspect: smooth tactical handling shift + crisp dual-stage mechanical bolt ticks
    air(0.0, 920, 1680, 1.8, 0.07, 0.062, 'bandpass');
    [
      { t: 0.05, f0: 660, f1: 980, dur: 0.058, amp: 0.062 },
      { t: 0.21, f0: 920, f1: 1340, dur: 0.062, amp: 0.064 },
      { t: 0.36, f0: 1180, f1: 1580, dur: 0.068, amp: 0.058 },
    ].forEach((s) => {
      tone(s.t, s.f0, s.f1, s.dur, s.amp, 'triangle', 0.003);
      tone(s.t + 0.006, s.f1 * 1.45, s.f1 * 1.62, s.dur * 0.85, s.amp * 0.45, 'sine', 0.003);
      air(s.t, 3200, 2000, 3.0, 0.016, 0.048, 'bandpass');
    });
  }

  /** Maliwan dual-element harmonic coil swap */
  public playElementSwitch(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [520, 780, 1170].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.035;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.25, t0 + 0.06);
      g.gain.setValueAtTime(0.065, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.09);
    });
  }

  /** Tediore digistruct weapon toss launch whoosh (filtered + air swoosh) */
  public playTedioreThrow(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const lp = this.createWarmLowpass(ctx, 2100, 680, 0.15, now, 1.0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    osc.connect(lp).connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.18);

    if (this.noiseBuf) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(880, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.13);
      bp.Q.setValueAtTime(1.5, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.12, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);
      air.connect(bp).connect(ng).connect(out);
      air.start(now);
      air.stop(now + 0.16);
    }
  }

  /** V8 Visceral Melee Blade Cut + Impact Body Thud (+ resonant boom & metallic ring on Backstab/Execute) */
  public playMeleeHit(heavy: boolean, isBackstab = false, isExecute = false): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const special = isBackstab || isExecute;

    // Blade slash cut transient
    if (this.noiseBuf) {
      const cut = ctx.createBufferSource();
      cut.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(heavy || special ? 2600 : 3100, now);
      bp.frequency.exponentialRampToValueAtTime(820, now + (heavy ? 0.095 : 0.065));
      bp.Q.setValueAtTime(1.8, now);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(heavy || special ? 0.23 : 0.17, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.1 : 0.07));
      cut.connect(bp).connect(cg).connect(out);
      cut.start(now);
      cut.stop(now + 0.11);
    }

    // Heavy body impact thud through soft saturation
    const clipper = this.createSoftClipper(ctx);
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(heavy ? 185 : 220, now);
    thud.frequency.exponentialRampToValueAtTime(heavy ? 46 : 64, now + (heavy ? 0.14 : 0.095));
    tg.gain.setValueAtTime(heavy ? 0.26 : 0.19, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.15 : 0.1));
    thud.connect(tg).connect(clipper).connect(out);
    thud.start(now);
    thud.stop(now + 0.16);

    // Extra resonant finisher boom + sharp metallic ring on Backstab or Execute
    if (special) {
      const boom = ctx.createOscillator();
      const bg = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(130, now);
      boom.frequency.exponentialRampToValueAtTime(34, now + 0.24);
      bg.gain.setValueAtTime(0.24, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      boom.connect(bg).connect(clipper);
      boom.start(now);
      boom.stop(now + 0.26);

      [isExecute ? 1980 : 1760, isExecute ? 2970 : 2640].forEach((hz, idx) => {
        const ring = ctx.createOscillator();
        const rg = ctx.createGain();
        ring.type = idx === 0 ? 'triangle' : 'sine';
        ring.frequency.setValueAtTime(hz, now + idx * 0.015);
        ring.frequency.exponentialRampToValueAtTime(hz * 1.06, now + 0.18);
        rg.gain.setValueAtTime(idx === 0 ? 0.1 : 0.075, now + idx * 0.015);
        rg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        ring.connect(rg).connect(out);
        ring.start(now + idx * 0.015);
        ring.stop(now + 0.26);
      });
    }
  }

  /** V8 Upgraded Kill Confirm: Punchy low thump (150 -> 58 Hz) + rising dual-note chime scaling subtly with combo */
  public playKillConfirm(combo = 1): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Low confirmation thump
    const clipper = this.createSoftClipper(ctx);
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(150, now);
    thump.frequency.exponentialRampToValueAtTime(58, now + 0.11);
    tg.gain.setValueAtTime(0.16, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thump.connect(tg).connect(clipper).connect(out);
    thump.start(now);
    thump.stop(now + 0.13);

    // Rising dual-note chime scaling subtly with combo
    const semitones = Math.min(8, Math.max(0, combo - 1));
    const pitchScale = Math.pow(2, semitones / 12);
    const notes = [
      { t: 0.0, f0: 1320 * pitchScale, f1: 1760 * pitchScale, dur: 0.085, amp: 0.1, type: 'triangle' as OscillatorType },
      { t: 0.045, f0: 1980 * pitchScale, f1: 2640 * pitchScale, dur: 0.115, amp: 0.09, type: 'sine' as OscillatorType },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.f0, now + n.t);
      osc.frequency.exponentialRampToValueAtTime(n.f1, now + n.t + n.dur);
      g.gain.setValueAtTime(n.amp, now + n.t);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.dur + 0.02);
      osc.connect(g).connect(out);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.dur + 0.03);
    }
  }

  /** Escalating comic-arcade announcer chord fanfare for 2x / 3x / 4x / 5x / 6x+ kill streaks */
  public playKillStreak(streak: number): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const tier = Math.min(5, Math.max(2, streak));
    const chords: Record<number, number[]> = {
      2: [523.25, 659.25],
      3: [587.33, 739.99, 880.0],
      4: [659.25, 830.61, 987.77, 1318.5],
      5: [783.99, 987.77, 1174.66, 1567.98],
    };
    const notes = chords[tier] ?? chords[5];
    const warmLp = this.createWarmLowpass(ctx, 2900, 1450, 0.42, now, 0.75);
    warmLp.connect(out);
    this.tapSfxReverb(ctx, warmLp, 0.22, now);
    notes.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = tier >= 4 && idx < 2 ? 'sawtooth' : 'triangle';
      const t0 = now + idx * 0.045;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(tier >= 4 ? 0.072 : 0.062, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.34);
      osc.connect(g).connect(warmLp);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  /** Salvage ground loot crunch + golden Vault Shard chime */
  public playSalvage(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    if (this.noiseBuf) {
      const crunch = ctx.createBufferSource();
      crunch.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      bp.Q.setValueAtTime(1.8, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.095, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
      crunch.connect(bp).connect(ng).connect(out);
      crunch.start(now);
      crunch.stop(now + 0.05);
    }
    [587.33, 880, 1174.66].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const t0 = now + i * 0.045;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.1, t0 + 0.08);
      g.gain.setValueAtTime(i === 0 ? 0.08 : 0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.22);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  /** Grav-lift jump pad launch sweep */
  public playJumpPad(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.24);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.3);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(600, now);
    hp.frequency.exponentialRampToValueAtTime(3200, now + 0.22);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.12, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(hp).connect(ng).connect(out);
    src.start(now);
    src.stop(now + 0.26);
  }

  /** V13.2: Deep concussive ordnance detonation boom (filtered sub + broadband gunpowder roar + room tail) */
  public playExplosion(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const clipper = this.createSoftClipper(ctx);

    const subLp = this.createWarmLowpass(ctx, 420, 95, 0.42, now, 0.9);
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    sg.gain.setValueAtTime(0.36, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.46);
    sub.connect(subLp).connect(sg).connect(clipper).connect(out);
    sub.start(now);
    sub.stop(now + 0.48);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = this.createWarmLowpass(ctx, 2100, 175, 0.42, now, 0.85);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.34, now);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
    src.connect(lp).connect(ng).connect(clipper).connect(out);
    this.tapSfxReverb(ctx, ng, 0.28, now);
    src.start(now);
    src.stop(now + 0.48);

    // Sharp initial pressure crack
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2100, now);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.22, now);
    cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
    crack.connect(hp).connect(cg).connect(out);
    crack.start(now);
    crack.stop(now + 0.065);
  }

  /** Distinct signature audio for Melt / Overload / Shatter elemental reactions (warm filtered, zero raw buzz) */
  public playElementalReaction(kind: ElementalReactionId): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (kind === 'melt') {
      const lp = this.createWarmLowpass(ctx, 1450, 130, 0.34, now, 1.0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.34);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
      osc.connect(lp).connect(g).connect(out);
      this.tapSfxReverb(ctx, g, 0.2, now);
      osc.start(now);
      osc.stop(now + 0.38);
      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(1800, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.16, now);
        ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
        src.connect(hp).connect(ng).connect(out);
        src.start(now);
        src.stop(now + 0.3);
      }
      return;
    }

    if (kind === 'overload') {
      const arcLp = this.createWarmLowpass(ctx, 3200, 780, 0.24, now, 1.4);
      arcLp.connect(out);
      [740, 1110, 1480, 2220].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        const t0 = now + i * 0.028;
        osc.frequency.setValueAtTime(hz, t0);
        osc.frequency.exponentialRampToValueAtTime(hz * 0.52, t0 + 0.14);
        g.gain.setValueAtTime(0.085, t0);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.16);
        osc.connect(g).connect(arcLp);
        osc.start(t0);
        osc.stop(t0 + 0.18);
      });
      if (this.noiseBuf) {
        const snap = ctx.createBufferSource();
        snap.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3200, now);
        bp.Q.setValueAtTime(2.0, now);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.16, now);
        sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
        snap.connect(bp).connect(sg).connect(out);
        snap.start(now);
        snap.stop(now + 0.11);
      }
      return;
    }

    // Shatter crystalline ice fracture chime
    [1760, 2349.32, 3135.96, 4186.01].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.024;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.08, t0 + 0.12);
      g.gain.setValueAtTime(0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.24);
      osc.connect(g).connect(out);
      this.tapSfxReverb(ctx, g, 0.16, t0);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }

  /** V13.2: Crisp CC0 slide/bolt lock-in + warm harmonic active-reload sweet-spot chime (classic arcade cue in 'classic' mode) */
  public playPerfectReload(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (this.sfxProfile === 'classic') {
      [880, 1318.5, 1760].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === 0 ? 'square' : 'triangle';
        const t0 = now + i * 0.035;
        osc.frequency.setValueAtTime(hz, t0);
        g.gain.setValueAtTime(i === 0 ? 0.075 : 0.095, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
        osc.connect(g).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.2);
      });
      return;
    }

    const cachedSlide = this.gunSfxBuffers.reloadPistol;
    if (cachedSlide) {
      const src = ctx.createBufferSource();
      src.buffer = cachedSlide;
      src.playbackRate.setValueAtTime(1.06 + Math.random() * 0.04, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.42, now);
      src.connect(sg).connect(out);
      src.start(now);
    }

    [880, 1318.5, 1760].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const t0 = now + i * 0.035;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.082 : 0.092, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.19);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.21);
    });
  }

  /** V13.2: Dull damped steel bolt-jam clunk (classic square clunk in 'classic' mode) */
  public playReloadJam(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    if (this.sfxProfile === 'classic') {
      [165, 118].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        const t0 = now + i * 0.055;
        osc.frequency.setValueAtTime(hz, t0);
        osc.frequency.exponentialRampToValueAtTime(hz * 0.72, t0 + 0.08);
        g.gain.setValueAtTime(0.09, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
        osc.connect(g).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.11);
      });
      return;
    }
    const lp = this.createWarmLowpass(ctx, 640, 220, 0.16, now, 1.0);
    lp.connect(out);
    [185, 128].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.055;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.68, t0 + 0.08);
      g.gain.setValueAtTime(0.14, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.095);
      osc.connect(g).connect(lp);
      osc.start(t0);
      osc.stop(t0 + 0.11);
    });
    if (this.noiseBuf) {
      const clunk = ctx.createBufferSource();
      clunk.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.Q.setValueAtTime(2.4, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.12, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
      clunk.connect(bp).connect(ng).connect(out);
      clunk.start(now);
      clunk.stop(now + 0.052);
    }
  }

  /** VEX Phase Hunt bullet-time bass drop & cyan resonance */
  public playPhaseHunt(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const bass = ctx.createOscillator();
    const bg = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(220, now);
    bass.frequency.exponentialRampToValueAtTime(42, now + 0.55);
    bg.gain.setValueAtTime(0.24, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    bass.connect(bg).connect(out);
    bass.start(now);
    bass.stop(now + 0.6);

    const shimmer = ctx.createOscillator();
    const sg = ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(1480, now);
    shimmer.frequency.exponentialRampToValueAtTime(740, now + 0.45);
    sg.gain.setValueAtTime(0.08, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    shimmer.connect(sg).connect(out);
    shimmer.start(now);
    shimmer.stop(now + 0.5);
  }

  /** TITAN Kairos Aegis ground slam + hexagonal barrier hum */
  public playAegisDeploy(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const clipper = this.createSoftClipper(ctx);
    const slamLp = this.createWarmLowpass(ctx, 720, 120, 0.44, now, 1.0);
    const slam = ctx.createOscillator();
    const sg = ctx.createGain();
    slam.type = 'sawtooth';
    slam.frequency.setValueAtTime(160, now);
    slam.frequency.exponentialRampToValueAtTime(32, now + 0.44);
    sg.gain.setValueAtTime(0.32, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
    slam.connect(slamLp).connect(sg).connect(clipper).connect(out);
    this.tapSfxReverb(ctx, sg, 0.24, now);
    slam.start(now);
    slam.stop(now + 0.5);

    [330, 495, 660].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + 0.04 + i * 0.035;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.38);
      osc.connect(g).connect(out);
      this.tapSfxReverb(ctx, g, 0.2, t0);
      osc.start(t0);
      osc.stop(t0 + 0.4);
    });
  }

  /** High-tech hexagonal energy deflection ping when barrier blocks enemy fire */
  public playBarrierBlock(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1240, now);
    osc.frequency.exponentialRampToValueAtTime(1960, now + 0.09);
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** RIFT Blade Storm unsheathing cyber-katana surge */
  public playRiftBladeStorm(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const bladeLp = this.createWarmLowpass(ctx, 3400, 1200, 0.36, now, 1.0);
    bladeLp.connect(out);
    this.tapSfxReverb(ctx, bladeLp, 0.24, now);
    [520, 1040, 2080].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 2 ? 'sine' : 'triangle';
      const t0 = now + i * 0.035;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.45, t0 + 0.18);
      g.gain.setValueAtTime(0.11, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.28);
      osc.connect(g).connect(bladeLp);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
    if (this.noiseBuf) {
      const draw = ctx.createBufferSource();
      draw.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      bp.frequency.exponentialRampToValueAtTime(5200, now + 0.22);
      bp.Q.setValueAtTime(3.6, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
      draw.connect(bp).connect(ng).connect(out);
      draw.start(now);
      draw.stop(now + 0.28);
    }
  }

  /** Piercing crescent sword-wave slash */
  public playSwordWave(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2800, now);
    bp.frequency.exponentialRampToValueAtTime(540, now + 0.16);
    bp.Q.setValueAtTime(3.2, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
    src.connect(bp).connect(ng).connect(out);
    this.tapSfxReverb(ctx, ng, 0.18, now);
    src.start(now);
    src.stop(now + 0.2);

    const waveLp = this.createWarmLowpass(ctx, 2600, 480, 0.17, now, 1.1);
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.16);
    og.gain.setValueAtTime(0.085, now);
    og.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
    osc.connect(waveLp).connect(og).connect(out);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Mischievous golden loot goblin cackle */
  public playGoblinLaugh(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [760, 920, 700, 980, 820].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.065;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.18, t0 + 0.045);
      g.gain.setValueAtTime(0.075, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.055);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.06);
    });
  }

  /** Triumphant Wave Contract completion brass fanfare */
  public playContractComplete(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.065;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.1, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.36);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
  }

  /** Resonant Boss Shield Crystal shatter cascade */
  public playCrystalShatter(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [2637, 2093, 3136, 1568, 3520].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.028;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.78, t0 + 0.22);
      g.gain.setValueAtTime(0.095, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.28);
    });
  }

  /** Stylish arcade chord stab when style rank levels up (D -> SSS) */
  public playStyleRankUp(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const lp = this.createWarmLowpass(ctx, 3200, 1500, 0.32, now, 0.8);
    lp.connect(out);
    this.tapSfxReverb(ctx, lp, 0.2, now);
    [587.33, 880, 1174.66, 1760].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i >= 2 ? 'sine' : 'triangle';
      const t0 = now + i * 0.022;
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.072, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.28);
      osc.connect(g).connect(lp);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }

  /** V5: Tactical grenade pin pop & toss arc whoosh (tactile metal ring click, zero square wave) */
  public playGrenadeThrow(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = this.sfxProfile === 'classic' ? 'square' : 'triangle';
    click.frequency.setValueAtTime(this.sfxProfile === 'classic' ? 1450 : 2150, now);
    click.frequency.exponentialRampToValueAtTime(this.sfxProfile === 'classic' ? 620 : 1180, now + 0.035);
    cg.gain.setValueAtTime(0.085, now);
    cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);
    click.connect(cg).connect(out);
    click.start(now);
    click.stop(now + 0.048);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250, now + 0.02);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    bp.Q.setValueAtTime(1.4, now + 0.02);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.15, now + 0.02);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
    src.connect(bp).connect(ng).connect(out);
    src.start(now + 0.02);
    src.stop(now + 0.19);
  }

  /** V5: Singularity vortex gravitational pull hum */
  public playSingularityPull(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [130, 196, 392].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz * 1.4, now);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.55, now + 0.65);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.075, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.7);
    });
  }

  /** V5: Singularity final implosion detonation boom */
  public playSingularityBoom(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const clipper = this.createSoftClipper(ctx);
    const subLp = this.createWarmLowpass(ctx, 560, 100, 0.5, now, 0.95);
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(250, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.5);
    sg.gain.setValueAtTime(0.34, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.54);
    sub.connect(subLp).connect(sg).connect(clipper).connect(out);
    sub.start(now);
    sub.stop(now + 0.56);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = this.createWarmLowpass(ctx, 2200, 160, 0.42, now, 0.85);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.44);
    src.connect(lp).connect(ng).connect(clipper).connect(out);
    this.tapSfxReverb(ctx, ng, 0.28, now);
    src.start(now);
    src.stop(now + 0.46);
  }

  /** V5: BL4 Grapple Hook cable fire zip + pneumatic burst + latch clank */
  public playGrappleShoot(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const zipLp = this.createWarmLowpass(ctx, 2400, 980, 0.15, now, 1.0);
    const zip = ctx.createOscillator();
    const zg = ctx.createGain();
    zip.type = 'triangle';
    zip.frequency.setValueAtTime(480, now);
    zip.frequency.exponentialRampToValueAtTime(1950, now + 0.14);
    zg.gain.setValueAtTime(0.11, now);
    zg.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    zip.connect(zipLp).connect(zg).connect(out);
    zip.start(now);
    zip.stop(now + 0.17);

    if (this.noiseBuf) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(3400, now + 0.11);
      bp.Q.setValueAtTime(2.0, now);
      const ag = ctx.createGain();
      ag.gain.setValueAtTime(0.13, now);
      ag.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
      air.connect(bp).connect(ag).connect(out);
      air.start(now);
      air.stop(now + 0.13);
    }

    const latch = ctx.createOscillator();
    const lg = ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(1680, now + 0.09);
    latch.frequency.exponentialRampToValueAtTime(2640, now + 0.16);
    lg.gain.setValueAtTime(0.095, now + 0.09);
    lg.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
    latch.connect(lg).connect(out);
    latch.start(now + 0.09);
    latch.stop(now + 0.2);
  }

  /** V6: Crisp ECHO-4 backpack open / close holographic UI chirp */
  public playInventoryOpen(open = true): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const freqs = open ? [520, 780, 1170] : [980, 660, 440];
    freqs.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.028;
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * (open ? 1.08 : 0.92), t0 + 0.08);
      g.gain.setValueAtTime(0.065, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.12);
    });
  }

  /** V5: Mid-air Double Jet Jump thruster pop */
  public playDoubleJump(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.14);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.17);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1400, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.11, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(hp).connect(ng).connect(out);
    src.start(now);
    src.stop(now + 0.14);
  }

  /** V5: Moxxi Slot Machine spinning reel clicks */
  public playSlotSpin(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      const t0 = now + i * 0.085;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + (i % 4) * 140, t0);
      g.gain.setValueAtTime(0.065, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.06);
    }
  }

  /** V5: Moxxi Slot Machine legendary jackpot bell fanfare */
  public playSlotJackpot(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((hz, i) => {
      const t0 = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.11, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.42);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
  }

  /** V5: Moxxi Slot Machine bomb trap warning ticks */
  public playSlotBomb(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const lp = this.createWarmLowpass(ctx, 2400, 1400, 0.55, now, 1.2);
    lp.connect(out);
    [0, 0.16, 0.32, 0.46].forEach((offset, i) => {
      const t0 = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880 + i * 160, t0);
      g.gain.setValueAtTime(0.1, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.08);
      osc.connect(g).connect(lp);
      osc.start(t0);
      osc.stop(t0 + 0.09);
    });
  }

  /** V5: Marcus Weapon Forge industrial clang + power-up chord */
  public playWeaponForge(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [440, 659.25, 880, 1318.5].forEach((hz, i) => {
      const t0 = now + i * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.05, t0 + 0.24);
      g.gain.setValueAtTime(i === 0 ? 0.12 : 0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.32);
      osc.connect(g).connect(out);
      this.tapSfxReverb(ctx, g, 0.18, t0);
      osc.start(t0);
      osc.stop(t0 + 0.35);
    });
  }

  /** V5: Kairos Vault Portal dimensional warp sweep */
  public playPortalWarp(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const lp = this.createWarmLowpass(ctx, 480, 2600, 0.55, now, 1.1);
    lp.connect(out);
    this.tapSfxReverb(ctx, lp, 0.24, now);
    [220, 440, 880].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(hz * 0.6, now);
      osc.frequency.exponentialRampToValueAtTime(hz * 2.4, now + 0.55);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.13 : 0.085, now + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);
      osc.connect(g).connect(lp);
      osc.start(now);
      osc.stop(now + 0.65);
    });
  }

  /** V5: Stalker crimson sniper rail lock-on charge whine */
  public playSniperCharge(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const lp = this.createWarmLowpass(ctx, 1100, 3200, 0.42, now, 1.6);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(2150, now + 0.42);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.46);
    osc.connect(lp).connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  /** V5: Weaver / Archon phase-blink lateral teleport shimmer */
  public playWeaverBlink(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1620, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
    g.gain.setValueAtTime(0.095, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /** V5: Crimson Archon orbital meteor impact explosion */
  public playArchonMeteor(): void {
    const audio = this.ensure();
    if (!audio || !this.noiseBuf) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const clipper = this.createSoftClipper(ctx);
    const subLp = this.createWarmLowpass(ctx, 520, 100, 0.42, now, 0.9);
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(180, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    sg.gain.setValueAtTime(0.32, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
    sub.connect(subLp).connect(sg).connect(clipper).connect(out);
    sub.start(now);
    sub.stop(now + 0.48);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = this.createWarmLowpass(ctx, 1800, 190, 0.36, now, 0.85);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.26, now);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
    src.connect(lp).connect(ng).connect(clipper).connect(out);
    this.tapSfxReverb(ctx, ng, 0.28, now);
    src.start(now);
    src.stop(now + 0.4);
  }

  /** V5: Mid-air Homing Missile interception crunch + reward ding */
  public playMissileIntercept(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [1318.5, 1975.5, 2637].forEach((hz, i) => {
      const t0 = now + i * 0.025;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.16);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    });
  }

  /** V5: Citadel Orbital Low-Gravity Pulse resonant harmonic */
  public playLowGravPulse(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    [110, 220, 554.37].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz, now);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.5, now + 0.55);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.15 : 0.075, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.68);
    });
  }

  /** V9: Bright metallic Vault Coin flip flick (1950 -> 2700 Hz + crisp overtone) */
  public playCoinToss(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const main = ctx.createOscillator();
    const mg = ctx.createGain();
    main.type = 'sine';
    main.frequency.setValueAtTime(1950, now);
    main.frequency.exponentialRampToValueAtTime(2700, now + 0.11);
    mg.gain.setValueAtTime(0.105, now);
    mg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    main.connect(mg).connect(out);
    main.start(now);
    main.stop(now + 0.175);

    const overtone = ctx.createOscillator();
    const og = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(3900, now);
    overtone.frequency.exponentialRampToValueAtTime(5100, now + 0.085);
    og.gain.setValueAtTime(0.055, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    overtone.connect(og).connect(out);
    overtone.start(now);
    overtone.stop(now + 0.13);
  }

  /** V9: Iconic golden ULTRAKILL Coin Ricochet "DING-ZING!!" rising with chain length */
  public playCoinRicochet(chainLen = 1): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const steps = Math.min(7, Math.max(0, chainLen - 1));
    const scale = Math.pow(2, steps / 12);

    // Metallic golden DING harmonics
    [2200, 3300, 4400].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz * scale, now);
      osc.frequency.exponentialRampToValueAtTime(hz * scale * 1.07, now + 0.14);
      g.gain.setValueAtTime(idx === 0 ? 0.13 : idx === 1 ? 0.095 : 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (0.28 - idx * 0.04));
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.3);
    });

    // Zipping electric ZING beam sweep + filtered soft-clipped punch
    const zingLp = this.createWarmLowpass(ctx, 4200, 1800, 0.11, now, 1.1);
    const zing = ctx.createOscillator();
    const zg = ctx.createGain();
    const clipper = this.createSoftClipper(ctx);
    zing.type = 'sawtooth';
    zing.frequency.setValueAtTime(1650 * scale, now);
    zing.frequency.exponentialRampToValueAtTime(3850 * scale, now + 0.09);
    zg.gain.setValueAtTime(0.1, now);
    zg.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
    zing.connect(zingLp).connect(zg).connect(clipper).connect(out);
    this.tapSfxReverb(ctx, zg, 0.2, now);
    zing.start(now);
    zing.stop(now + 0.14);
  }

  /** V9: Massive heavy metallic blade PARRY!! clang + low bass shockwave */
  public playParryClang(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const clipper = this.createSoftClipper(ctx);

    // Deep chest-rattling bass shockwave
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(168, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    sg.gain.setValueAtTime(0.32, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.31);
    sub.connect(sg).connect(clipper).connect(out);
    sub.start(now);
    sub.stop(now + 0.33);

    // Inharmonic heavy metallic sword-clash ringing bell (filtered steel resonance, zero square buzz)
    const bellLp = this.createWarmLowpass(ctx, 4800, 1900, 0.28, now, 1.2);
    bellLp.connect(out);
    this.tapSfxReverb(ctx, bellLp, 0.26, now);
    [1180, 1790, 2840, 3920].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type =
        this.sfxProfile === 'classic'
          ? idx < 2
            ? 'square'
            : 'triangle'
          : idx < 2
            ? 'triangle'
            : 'sine';
      osc.frequency.setValueAtTime(hz, now);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.94, now + 0.26);
      g.gain.setValueAtTime(idx === 0 ? 0.14 : idx === 1 ? 0.11 : 0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (0.3 - idx * 0.03));
      osc.connect(g).connect(bellLp);
      osc.start(now);
      osc.stop(now + 0.32);
    });

    // Sharp metallic clang transient burst
    if (this.noiseBuf) {
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3200, now);
      bp.Q.setValueAtTime(2.4, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
      burst.connect(bp).connect(ng).connect(out);
      this.tapSfxReverb(ctx, ng, 0.2, now);
      burst.start(now);
      burst.stop(now + 0.095);
    }
  }

  /** V9: Mountain / Blood Vault Shrine activation ritual cue */
  public playShrineActivate(kind: 'mountain' | 'blood'): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (kind === 'mountain') {
      [440, 659.25, 880, 1318.5].forEach((hz, idx) => {
        const t0 = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(hz, t0);
        osc.frequency.exponentialRampToValueAtTime(hz * 1.03, t0 + 0.35);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.095, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.42);
        osc.connect(g).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.45);
      });
      return;
    }

    // Blood Shrine: deep obsidian gong + crimson resonant sweep
    const clipper = this.createSoftClipper(ctx);
    const gongLp = this.createWarmLowpass(ctx, 640, 130, 0.48, now, 1.0);
    const gong = ctx.createOscillator();
    const gg = ctx.createGain();
    gong.type = 'sawtooth';
    gong.frequency.setValueAtTime(140, now);
    gong.frequency.exponentialRampToValueAtTime(42, now + 0.48);
    gg.gain.setValueAtTime(0.28, now);
    gg.gain.exponentialRampToValueAtTime(0.0008, now + 0.52);
    gong.connect(gongLp).connect(gg).connect(clipper).connect(out);
    this.tapSfxReverb(ctx, gg, 0.28, now);
    gong.start(now);
    gong.stop(now + 0.55);

    [220, 329.63, 659.25].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.85, now + 0.42);
      g.gain.setValueAtTime(0.08, now + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(g).connect(out);
      osc.start(now + idx * 0.04);
      osc.stop(now + 0.48);
    });
  }

  /** V9: Arcane anvil strike + ascending chime when inscribing a Weapon Enchantment */
  public playEnchantForge(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Anvil strike ping
    const anvil = ctx.createOscillator();
    const ag = ctx.createGain();
    anvil.type = 'triangle';
    anvil.frequency.setValueAtTime(1680, now);
    anvil.frequency.exponentialRampToValueAtTime(1520, now + 0.14);
    ag.gain.setValueAtTime(0.12, now);
    ag.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    anvil.connect(ag).connect(out);
    anvil.start(now);
    anvil.stop(now + 0.2);

    // Shimmering pentatonic enchantment arpeggio
    [587.33, 880, 1174.66, 1760].forEach((hz, idx) => {
      const t0 = now + 0.04 + idx * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.085, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.34);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  /** V9: Triumphant Vault Beacon 100% capture nuclear surge fanfare */
  public playBeaconComplete(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const clipper = this.createSoftClipper(ctx);
    const waveLp = this.createWarmLowpass(ctx, 520, 110, 0.52, now, 0.9);
    const wave = ctx.createOscillator();
    const wg = ctx.createGain();
    wave.type = 'sawtooth';
    wave.frequency.setValueAtTime(124, now);
    wave.frequency.exponentialRampToValueAtTime(34, now + 0.52);
    wg.gain.setValueAtTime(0.28, now);
    wg.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);
    wave.connect(waveLp).connect(wg).connect(clipper).connect(out);
    this.tapSfxReverb(ctx, wg, 0.26, now);
    wave.start(now);
    wave.stop(now + 0.58);

    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((hz, idx) => {
      const t0 = now + idx * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.095, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.5);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.54);
    });
  }

  private tapReverb(
    ctx: AudioContext,
    source: AudioNode,
    revSend: GainNode | null,
    amount: number,
    now: number
  ): void {
    if (!revSend || amount <= 0.001) return;
    const tap = ctx.createGain();
    tap.gain.setValueAtTime(amount, now);
    source.connect(tap).connect(revSend);
  }

  private connectPanned(
    ctx: AudioContext,
    source: AudioNode,
    dest: AudioNode,
    pan: number,
    now: number
  ): AudioNode {
    if (Math.abs(pan) > 0.01 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(pan, -0.92, 0.92), now);
      source.connect(panner).connect(dest);
      return panner;
    }
    source.connect(dest);
    return source;
  }

  private buildTrackStereoDelay(
    ctx: AudioContext,
    trackBus: GainNode,
    revSend: GainNode | null,
    delaySec: number,
    feedback: number,
    now: number
  ): { send: GainNode; fbGain: GainNode } | null {
    if (typeof ctx.createDelay !== 'function') return null;
    const safeDelay = clamp(delaySec, 0.08, 0.95);
    const safeFb = clamp(feedback, 0.08, 0.42);
    const send = ctx.createGain();
    send.gain.setValueAtTime(1.0, now);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(340, now);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2550, now);

    const delayL = ctx.createDelay(1.2);
    delayL.delayTime.setValueAtTime(safeDelay, now);
    const delayR = ctx.createDelay(1.2);
    delayR.delayTime.setValueAtTime(safeDelay * 1.015, now);

    const fbGain = ctx.createGain();
    fbGain.gain.setValueAtTime(safeFb, now);

    const outL = ctx.createGain();
    outL.gain.setValueAtTime(0.4, now);
    const outR = ctx.createGain();
    outR.gain.setValueAtTime(0.36, now);

    send.connect(hp).connect(lp).connect(delayL);
    delayL.connect(delayR);
    delayR.connect(fbGain).connect(delayL);

    delayL.connect(outL);
    delayR.connect(outR);
    this.connectPanned(ctx, outL, trackBus, -0.62, now);
    this.connectPanned(ctx, outR, trackBus, 0.62, now);
    if (revSend) {
      this.tapReverb(ctx, outL, revSend, 0.14, now);
      this.tapReverb(ctx, outR, revSend, 0.14, now);
    }
    return { send, fbGain };
  }

  private synthRiser(
    ctx: AudioContext,
    trackBus: GainNode,
    revSend: GainNode | null,
    now: number,
    dur: number,
    rootMidi: number
  ): void {
    const safeDur = clamp(dur, 0.5, 4.5);
    if (this.noiseBuf) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuf;
      noise.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.2, now);
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(3800, now + safeDur);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0008, now);
      ng.gain.exponentialRampToValueAtTime(0.044, now + safeDur * 0.94);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + safeDur);
      noise.connect(bp).connect(ng).connect(trackBus);
      this.tapReverb(ctx, ng, revSend, 0.25, now);
      noise.start(now);
      noise.stop(now + safeDur + 0.02);
    }

    const baseHz = this.clampHz(midiToHz(rootMidi + 12));
    const sweep = ctx.createOscillator();
    const sg = ctx.createGain();
    sweep.type = 'sine';
    sweep.frequency.setValueAtTime(baseHz, now);
    sweep.frequency.exponentialRampToValueAtTime(this.clampHz(baseHz * 2), now + safeDur);
    sg.gain.setValueAtTime(0.0008, now);
    sg.gain.exponentialRampToValueAtTime(0.024, now + safeDur * 0.9);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + safeDur);
    sweep.connect(sg).connect(trackBus);
    this.tapReverb(ctx, sg, revSend, 0.22, now);
    sweep.start(now);
    sweep.stop(now + safeDur + 0.02);
  }

  private synthTaiko(
    ctx: AudioContext,
    trackBus: GainNode,
    revSend: GainNode | null,
    now: number,
    vel: number
  ): void {
    const dur = 0.42;
    const amp = clamp(0.11 * vel, 0.01, 0.16);
    const body = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(118, now);
    body.frequency.exponentialRampToValueAtTime(46, now + 0.14);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + dur);
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    body.connect(lp).connect(g).connect(trackBus);
    this.tapReverb(ctx, g, revSend, 0.34, now);
    body.start(now);
    body.stop(now + dur + 0.02);

    if (this.noiseBuf) {
      const skin = ctx.createBufferSource();
      skin.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.Q.setValueAtTime(1.4, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(amp * 0.48, now);
      sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
      skin.connect(bp).connect(sg).connect(trackBus);
      skin.start(now);
      skin.stop(now + 0.08);
    }
  }

  private synthAmbiencePulse(
    ctx: AudioContext,
    trackBus: GainNode,
    now: number,
    barDur: number,
    kind: AmbienceKind,
    gain: number
  ): void {
    if (!this.noiseBuf || gain <= 0.0005) return;
    const dur = clamp(barDur * 1.08, 0.8, 3.2);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    if (kind === 'rain-vinyl') {
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(2200, now);
      flt.Q.setValueAtTime(0.65, now);
    } else if (kind === 'bamboo-wind') {
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(980, now);
      flt.frequency.linearRampToValueAtTime(1240, now + dur * 0.5);
      flt.frequency.linearRampToValueAtTime(920, now + dur);
      flt.Q.setValueAtTime(1.8, now);
    } else {
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1450, now);
      flt.Q.setValueAtTime(1.2, now);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(gain, now + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0005, now + dur);
    src.connect(flt).connect(g).connect(trackBus);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  private synthKick(
    ctx: AudioContext,
    trackBus: GainNode,
    duckBus: GainNode,
    now: number,
    stepSec: number,
    preset: KickPreset,
    vel: number,
    isTurnaround: boolean
  ): void {
    const pitchDur = Math.min(0.068, Math.max(0.036, stepSec * preset.pitchDurMult));
    const ampDur = Math.max(0.065, stepSec * preset.ampDurMult);
    const amp = Math.max(0.002, preset.baseGain * vel);
    const startHz = this.clampHz(isTurnaround ? preset.startHz * 0.88 : preset.startHz);
    const endHz = this.clampHz(preset.endHz);

    // Deep round sub sine sweep (100% dry on trackBus)
    const kick = ctx.createOscillator();
    const kg = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(startHz, now);
    kick.frequency.exponentialRampToValueAtTime(endHz, now + pitchDur);
    kg.gain.setValueAtTime(amp, now);
    kg.gain.exponentialRampToValueAtTime(0.0008, now + ampDur);
    if (preset.drive) {
      const clipper = this.createSoftClipper(ctx);
      kick.connect(kg).connect(clipper).connect(trackBus);
    } else {
      kick.connect(kg).connect(trackBus);
    }
    kick.start(now);
    kick.stop(now + ampDur + 0.015);

    // Tight short lowpass beater body thump (14ms, warm & woody — zero laser beep!)
    if (preset.clickGain > 0.001) {
      const thump = ctx.createOscillator();
      const thumpLp = ctx.createBiquadFilter();
      const cg = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(this.clampHz(preset.clickHz), now);
      thump.frequency.exponentialRampToValueAtTime(84, now + 0.014);
      thumpLp.type = 'lowpass';
      thumpLp.frequency.setValueAtTime(920, now);
      const cAmp = Math.max(0.001, preset.clickGain * (isTurnaround ? 0.55 : Math.min(1.12, vel)));
      cg.gain.setValueAtTime(cAmp, now);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);
      thump.connect(thumpLp).connect(cg).connect(trackBus);
      thump.start(now);
      thump.stop(now + 0.024);
    }

    // Musical sidechain ducking on activeDuckBus (no cancelScheduledValues so lookahead stacks cleanly)
    if (vel >= 0.45 && now >= this.duckReleaseTime) {
      const duckFloor = Math.max(0.55, 1.0 - Math.min(0.4, vel * 0.32));
      const recoverSec = Math.max(0.04, Math.min(0.22, stepSec * 1.75));
      duckBus.gain.setValueAtTime(1.0, now);
      duckBus.gain.linearRampToValueAtTime(duckFloor, now + 0.012);
      duckBus.gain.exponentialRampToValueAtTime(1.0, now + recoverSec);
      this.duckReleaseTime = now + recoverSec + 0.002;
    }
  }

  private synthSnare(
    ctx: AudioContext,
    trackBus: GainNode,
    revSend: GainNode | null,
    now: number,
    stepSec: number,
    preset: SnarePreset,
    vel: number,
    isFill: boolean
  ): void {
    const dur = Math.min(0.145, Math.max(0.085, stepSec * preset.durMult * (isFill ? 0.78 : 1.0)));
    const amp = Math.max(0.002, preset.baseGain * vel);

    const snareOut = ctx.createGain();
    snareOut.gain.setValueAtTime(1.0, now);
    snareOut.connect(trackBus);
    this.tapReverb(ctx, snareOut, revSend, 0.18, now);

    // Clean sine drum shell body (185 -> 110 Hz, ~65ms) — zero out-of-key square oscillators!
    const bodyDur = Math.min(0.072, dur * 0.68);
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(this.clampHz(preset.bodyStartHz), now);
    body.frequency.exponentialRampToValueAtTime(this.clampHz(preset.bodyEndHz), now + bodyDur * 0.82);
    bg.gain.setValueAtTime(amp * (preset.style === 'brush-rim' ? 0.65 : 0.88), now);
    bg.gain.exponentialRampToValueAtTime(0.0008, now + bodyDur);
    body.connect(bg).connect(snareOut);
    body.start(now);
    body.stop(now + bodyDur + 0.015);

    if (this.noiseBuf) {
      // Layer 1: Warm mid-snare wires (bandpass ~1500 Hz)
      const midWire = ctx.createBufferSource();
      midWire.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(this.clampHz(preset.noiseFreqHz), now);
      bp.Q.setValueAtTime(preset.noiseQ, now);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(amp * 0.92, now);
      mg.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      midWire.connect(bp).connect(mg).connect(snareOut);
      midWire.start(now);
      midWire.stop(now + dur + 0.015);

      // Layer 2: Crisp snare air snap (highpass 3600 Hz)
      const airDur = Math.max(0.055, dur * 0.72);
      const airWire = ctx.createBufferSource();
      airWire.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3600, now);
      const ag = ctx.createGain();
      ag.gain.setValueAtTime(amp * 0.42, now);
      ag.gain.exponentialRampToValueAtTime(0.0008, now + airDur);
      airWire.connect(hp).connect(ag).connect(snareOut);
      airWire.start(now);
      airWire.stop(now + airDur + 0.015);

      // Optional subtle 2-tap studio clap transient for trance / electro
      if ((preset.style === 'hyper-clap' || preset.style === 'foundry-anvil') && vel >= 0.7) {
        const clap = ctx.createBufferSource();
        clap.buffer = this.noiseBuf;
        const cBp = ctx.createBiquadFilter();
        cBp.type = 'bandpass';
        cBp.frequency.setValueAtTime(1950, now + 0.01);
        cBp.Q.setValueAtTime(1.15, now + 0.01);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(amp * 0.48, now + 0.01);
        cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.058);
        clap.connect(cBp).connect(cg).connect(snareOut);
        clap.start(now + 0.01);
        clap.stop(now + 0.068);
      }
    }

    // Deep subtle war-tom weight on accented war-snare / cinema-tom hits
    if ((preset.style === 'war-snare' || preset.style === 'cinema-tom') && vel >= 0.8) {
      const tom = ctx.createOscillator();
      const tg = ctx.createGain();
      tom.type = 'sine';
      tom.frequency.setValueAtTime(preset.style === 'cinema-tom' ? 132 : 124, now);
      tom.frequency.exponentialRampToValueAtTime(60, now + dur * 0.88);
      tg.gain.setValueAtTime(amp * 0.58, now);
      tg.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      tom.connect(tg).connect(snareOut);
      tom.start(now);
      tom.stop(now + dur + 0.015);
    }

    // Crisp woody bamboo/rim transient for lofi-rim & guzheng-rim
    if ((preset.style === 'lofi-rim' || preset.style === 'guzheng-rim') && vel >= 0.45) {
      const rim = ctx.createOscillator();
      const rg = ctx.createGain();
      rim.type = 'triangle';
      rim.frequency.setValueAtTime(preset.style === 'guzheng-rim' ? 880 : 620, now);
      rim.frequency.exponentialRampToValueAtTime(preset.style === 'guzheng-rim' ? 420 : 310, now + 0.018);
      rg.gain.setValueAtTime(amp * 0.42, now);
      rg.gain.exponentialRampToValueAtTime(0.0008, now + 0.024);
      rim.connect(rg).connect(snareOut);
      rim.start(now);
      rim.stop(now + 0.03);
    }
  }

  private synthHat(
    ctx: AudioContext,
    trackBus: GainNode,
    revSend: GainNode | null,
    now: number,
    stepSec: number,
    preset: HatPreset,
    vel: number,
    triggerCrash: boolean,
    pan = 0
  ): void {
    if (!this.noiseBuf) return;
    if (vel > 0.01) {
      const isOpen = vel >= 0.65;
      const hatDur = Math.min(0.058, Math.max(0.02, stepSec * (isOpen ? 0.42 : 0.2)));
      const hat = ctx.createBufferSource();
      hat.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(this.clampHz(isOpen ? preset.openFreqHz : preset.closedFreqHz), now);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(Math.max(0.001, preset.baseGain * vel), now);
      hg.gain.exponentialRampToValueAtTime(0.0008, now + hatDur);
      hat.connect(hp).connect(hg);
      this.connectPanned(ctx, hg, trackBus, pan, now);
      this.tapReverb(ctx, hg, revSend, 0.06, now);
      hat.start(now);
      hat.stop(now + hatDur + 0.01);
    }

    if (triggerCrash) {
      const crashDur = Math.min(0.65, stepSec * 4.2);
      const crash = ctx.createBufferSource();
      crash.buffer = this.noiseBuf;
      crash.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(4800, now);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.032, now);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + crashDur);
      crash.connect(hp).connect(cg).connect(trackBus);
      this.tapReverb(ctx, cg, revSend, 0.22, now);
      crash.start(now);
      crash.stop(now + crashDur + 0.015);
    }
  }

  private synthBass(
    ctx: AudioContext,
    duckBus: GainNode,
    now: number,
    stepSec: number,
    preset: BassPreset,
    rootMidi: number,
    stepData: BassStep,
    isBeat: boolean,
    heavyMode: boolean,
    gainScale = 1.0
  ): void {
    const hz = this.clampHz(midiToHz(rootMidi + stepData.semi));
    const dur = Math.max(0.055, stepSec * (stepData.durSteps ?? 0.95) * 0.96);
    const vel = (stepData.vel ?? 1.0) * gainScale;
    const attack =
      preset.style === 'cinema-cello'
        ? 0.028
        : preset.sidechainBeats && isBeat
          ? 0.01
          : 0.006;
    const peakGain = Math.max(0.002, preset.baseGain * vel);

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    const qVal = Math.min(2.6, heavyMode ? preset.filterQ * 1.12 : preset.filterQ);
    flt.Q.setValueAtTime(qVal, now);
    const startCutoff = this.clampHz(stepData.accent ? preset.accentFilterHz : preset.filterStartHz);
    const endCutoff = this.clampHz(preset.filterEndHz);
    flt.frequency.setValueAtTime(startCutoff, now);
    flt.frequency.exponentialRampToValueAtTime(endCutoff, now + dur);

    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.001, now);
    bg.gain.linearRampToValueAtTime(peakGain, now + attack);
    bg.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    if (preset.drive) {
      const clipper = this.createSoftClipper(ctx);
      flt.connect(bg).connect(clipper).connect(duckBus);
    } else {
      flt.connect(bg).connect(duckBus);
    }

    const slideTargetHz =
      stepData.slideToSemi !== undefined ? this.clampHz(midiToHz(rootMidi + stepData.slideToSemi)) : null;

    // Warm analog bass voices — ZERO raw square oscillators!
    if (
      preset.style === 'industrial-grit' ||
      preset.style === 'boss-ostinato' ||
      preset.style === 'acid-303' ||
      preset.style === 'cinema-cello' ||
      preset.style === 'orchestral-sub' ||
      preset.style === 'dreamwave-oct'
    ) {
      const voices: readonly (readonly [OscillatorType, number])[] = [
        ['sawtooth', -5],
        ['triangle', 5],
      ];
      for (const [wave, detune] of voices) {
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(hz, now);
        if (slideTargetHz !== null) {
          osc.frequency.exponentialRampToValueAtTime(slideTargetHz, now + dur * 0.85);
        }
        osc.detune.setValueAtTime(detune, now);
        osc.connect(flt);
        osc.start(now);
        osc.stop(now + dur + 0.015);
      }
    } else if (preset.style === 'western-twang' || preset.style === 'jazz-upright') {
      const voices: readonly (readonly [OscillatorType, number])[] =
        preset.style === 'jazz-upright'
          ? [
              ['sine', 0],
              ['triangle', 3],
            ]
          : [
              ['triangle', -3],
              ['sawtooth', 3],
            ];
      for (const [wave, detune] of voices) {
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(
          this.clampHz(hz * (preset.style === 'jazz-upright' ? 1.012 : 1.022)),
          now
        );
        osc.frequency.exponentialRampToValueAtTime(hz, now + 0.015);
        if (slideTargetHz !== null) {
          osc.frequency.exponentialRampToValueAtTime(slideTargetHz, now + dur * 0.88);
        }
        osc.detune.setValueAtTime(detune, now);
        osc.connect(flt);
        osc.start(now);
        osc.stop(now + dur + 0.015);
      }
    } else if (
      preset.style === 'warm-sub' ||
      preset.style === 'liquid-sub' ||
      preset.style === 'eastern-sub'
    ) {
      const detunes: readonly number[] = preset.style === 'warm-sub' ? [0] : [-5, 5];
      for (const detune of detunes) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(hz, now);
        if (slideTargetHz !== null) {
          osc.frequency.exponentialRampToValueAtTime(slideTargetHz, now + dur * 0.88);
        }
        osc.detune.setValueAtTime(detune, now);
        osc.connect(flt);
        osc.start(now);
        osc.stop(now + dur + 0.016);
      }
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz, now);
      if (slideTargetHz !== null) {
        osc.frequency.exponentialRampToValueAtTime(slideTargetHz, now + dur * 0.85);
      }
      osc.connect(flt);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    }

    // Warm sub foundation on root notes (dry, pumps with duckBus)
    if (stepData.semi === 0 && preset.subGain > 0.001) {
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(hz, now);
      if (slideTargetHz !== null && (preset.style === 'liquid-sub' || preset.style === 'jazz-upright')) {
        sub.frequency.exponentialRampToValueAtTime(slideTargetHz, now + dur * 0.88);
      }
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(preset.subGain * vel, now + attack);
      sg.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      sub.connect(sg).connect(duckBus);
      sub.start(now);
      sub.stop(now + dur + 0.016);
    }
  }

  private synthPad(
    ctx: AudioContext,
    duckBus: GainNode,
    revSend: GainNode | null,
    now: number,
    stepSec: number,
    preset: PadPreset,
    chord: readonly number[],
    gainScale = 1.0,
    filterOpen = 1.0
  ): void {
    if (chord.length === 0 || gainScale <= 0.01) return;
    const dur = Math.max(0.14, stepSec * preset.durSteps);
    const attack = Math.max(0.018, Math.min(dur * 0.45, stepSec * preset.attackSteps));
    const voiceScale = 3 / Math.max(3, chord.length);
    const peakGain = Math.max(0.002, preset.baseGain * voiceScale * gainScale);
    const safeStartHz = Math.min(1850, this.clampHz(preset.filterStartHz * filterOpen));
    const safeEndHz = Math.min(safeStartHz, this.clampHz(preset.filterEndHz * filterOpen));

    const isWideStereo =
      preset.style === 'rhodes-warm' ||
      preset.style === 'cinema-strings' ||
      preset.style === 'dreamwave-juno' ||
      preset.style === 'ink-pad' ||
      preset.style === 'epic-orchestra';

    const makePadBus = (pan: number): BiquadFilterNode => {
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      if (
        preset.style === 'boss-brass' ||
        preset.style === 'cinema-strings' ||
        preset.style === 'epic-orchestra'
      ) {
        padFilter.frequency.setValueAtTime(Math.min(440, safeStartHz), now);
        padFilter.frequency.exponentialRampToValueAtTime(safeStartHz, now + attack);
        padFilter.frequency.exponentialRampToValueAtTime(safeEndHz, now + dur);
      } else if (preset.style === 'lush-warm' || preset.style === 'ink-pad') {
        padFilter.frequency.setValueAtTime(Math.min(580, safeStartHz), now);
        padFilter.frequency.exponentialRampToValueAtTime(safeStartHz, now + attack);
        padFilter.frequency.exponentialRampToValueAtTime(safeEndHz, now + dur);
      } else {
        padFilter.frequency.setValueAtTime(safeStartHz, now);
        padFilter.frequency.exponentialRampToValueAtTime(safeEndHz, now + dur);
      }
      const padGain = ctx.createGain();
      const chGain = isWideStereo ? peakGain * 0.66 : peakGain;
      padGain.gain.setValueAtTime(0.001, now);
      padGain.gain.linearRampToValueAtTime(chGain, now + attack);
      padGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      padFilter.connect(padGain);
      this.connectPanned(ctx, padGain, duckBus, pan, now);
      this.tapReverb(ctx, padGain, revSend, isWideStereo ? 0.34 : 0.28, now);
      return padFilter;
    };

    const padFilterL = isWideStereo ? makePadBus(-0.46) : makePadBus(0);
    const padFilterR = isWideStereo ? makePadBus(0.46) : padFilterL;

    // Warm Juno/String pad pairs — ZERO raw square or twin harsh sawtooths!
    const useHybridPair =
      preset.style === 'boss-brass' ||
      preset.style === 'dark-drone' ||
      preset.style === 'reactor-pad' ||
      preset.style === 'trance-supersaw' ||
      preset.style === 'western-tremolo' ||
      preset.style === 'cinema-strings' ||
      preset.style === 'dreamwave-juno' ||
      preset.style === 'epic-orchestra';
    const det = preset.detuneCents;

    chord.forEach((noteMidi, idx) => {
      const hz = this.clampHz(midiToHz(noteMidi));
      const strumOffset =
        preset.style === 'western-tremolo'
          ? idx * 0.008
          : preset.style === 'rhodes-warm'
            ? idx * 0.014
            : 0;
      const t0 = now + strumOffset;
      const tEnd = now + dur + 0.025;

      const pair: readonly (readonly [OscillatorType, number])[] = useHybridPair
        ? [
            ['triangle', -det],
            ['sawtooth', det],
          ]
        : [
            ['triangle', -det],
            ['sine', det],
          ];

      pair.forEach(([wave, detune], vIdx) => {
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(hz, t0);
        osc.detune.setValueAtTime(detune, t0);
        osc.connect(vIdx === 0 ? padFilterL : padFilterR);
        osc.start(t0);
        osc.stop(Math.max(t0 + 0.04, tEnd));
      });

      // Rhodes-warm gentle bell tine shimmer at chord onset
      if (preset.style === 'rhodes-warm') {
        const tine = ctx.createOscillator();
        const tg = ctx.createGain();
        tine.type = 'sine';
        tine.frequency.setValueAtTime(this.clampHz(hz * 2), t0);
        tg.gain.setValueAtTime(0.001, t0);
        tg.gain.linearRampToValueAtTime(0.16, t0 + 0.012);
        tg.gain.exponentialRampToValueAtTime(0.0008, t0 + Math.min(0.28, dur * 0.35));
        tine.connect(tg).connect(idx % 2 === 0 ? padFilterL : padFilterR);
        tine.start(t0);
        tine.stop(t0 + Math.min(0.32, dur * 0.4));
      }
    });
  }

  private synthArp(
    ctx: AudioContext,
    duckBus: GainNode,
    revSend: GainNode | null,
    now: number,
    stepSec: number,
    preset: ArpPreset,
    arpMidi: number,
    intensity: number,
    gainScale = 1.0,
    delaySend: GainNode | null = null,
    delayAmt = 0,
    step = 0
  ): void {
    if (gainScale <= 0.01) return;
    const hz = this.clampHz(midiToHz(arpMidi));
    const dur = Math.max(0.075, stepSec * preset.durMult);
    const peak = Math.max(0.002, preset.baseGain * (intensity >= 2 ? 1.08 : 0.96) * gainScale);
    const t0 = now;
    const tEnd = t0 + dur;
    const pitchPan = clamp(((arpMidi - 67) / 18) * 0.52, -0.52, 0.52);

    if (preset.style === 'fm-bell' || preset.style === 'rhodes-keys') {
      // Silky warm Rhodes / kalimba electric piano (2-op sine FM, zero metallic harshness)
      const isRhodes = preset.style === 'rhodes-keys';
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(hz, t0);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(this.clampHz(hz * 2.0), t0);
      modGain.gain.setValueAtTime(Math.max(8, hz * (isRhodes ? 0.52 : 0.65)), t0);
      modGain.gain.exponentialRampToValueAtTime(1.0, t0 + dur * (isRhodes ? 0.28 : 0.42));
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(this.clampHz(preset.filterStartHz), t0);
      lp.frequency.exponentialRampToValueAtTime(this.clampHz(preset.filterEndHz), tEnd);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, tEnd);
      mod.connect(modGain).connect(carrier.frequency);
      carrier.connect(lp).connect(g);
      this.connectPanned(ctx, g, duckBus, isRhodes ? pitchPan : 0, t0);
      this.tapReverb(ctx, g, revSend, isRhodes ? 0.28 : 0.22, t0);
      if (delaySend && delayAmt > 0.01) {
        this.tapReverb(ctx, g, delaySend, delayAmt * 0.6, t0);
      }
      mod.start(t0);
      carrier.start(t0);
      mod.stop(tEnd + 0.015);
      carrier.stop(tEnd + 0.015);
      return;
    }

    if (preset.style === 'felt-piano') {
      // Intimate physical-inspired muted felt piano (3 decaying partials + soft felt hammer thump)
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(2200, this.clampHz(preset.filterStartHz)), t0);
      lp.frequency.exponentialRampToValueAtTime(this.clampHz(preset.filterEndHz), tEnd);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, tEnd);
      lp.connect(g);
      this.connectPanned(ctx, g, duckBus, pitchPan, t0);
      this.tapReverb(ctx, g, revSend, 0.32, t0);
      if (delaySend && delayAmt > 0.01) {
        this.tapReverb(ctx, g, delaySend, delayAmt * 0.55, t0);
      }

      const partials: readonly [number, number, number, number][] = [
        [1.0, 0.72, 1.0, -2.5],
        [1.0, 0.36, 0.95, 2.5],
        [2.001, 0.24, 0.48, 0],
        [3.004, 0.09, 0.26, 0],
      ];
      for (const [mult, amp, decayRatio, det] of partials) {
        const f = this.clampHz(hz * mult);
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t0);
        if (det !== 0) osc.detune.setValueAtTime(det, t0);
        const pEnd = t0 + Math.max(0.05, dur * decayRatio);
        og.gain.setValueAtTime(amp, t0);
        og.gain.exponentialRampToValueAtTime(0.001, pEnd);
        osc.connect(og).connect(lp);
        osc.start(t0);
        osc.stop(pEnd + 0.015);
      }
      if (this.noiseBuf) {
        const felt = ctx.createBufferSource();
        felt.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(280, t0);
        bp.Q.setValueAtTime(1.2, t0);
        const fg = ctx.createGain();
        fg.gain.setValueAtTime(0.14, t0);
        fg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.028);
        felt.connect(bp).connect(fg).connect(lp);
        felt.start(t0);
        felt.stop(t0 + 0.035);
      }
      return;
    }

    if (preset.style === 'guzheng-pluck') {
      // Authentic Eastern Guzheng / Pipa plucked string with bright pick transient & pentatonic grace bend!
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.setValueAtTime(1.3, t0);
      lp.frequency.setValueAtTime(this.clampHz(Math.min(3400, hz * 5.2)), t0);
      lp.frequency.exponentialRampToValueAtTime(this.clampHz(Math.max(460, hz * 1.35)), tEnd);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, tEnd);
      lp.connect(g);
      this.connectPanned(ctx, g, duckBus, pitchPan, t0);
      this.tapReverb(ctx, g, revSend, 0.34, t0);
      if (delaySend && delayAmt > 0.01) {
        this.tapReverb(ctx, g, delaySend, delayAmt * 0.65, t0);
      }

      const graceBend = step % 4 === 0 ? 0.988 : 1.006;
      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(this.clampHz(hz * graceBend), t0);
      body.frequency.exponentialRampToValueAtTime(hz, t0 + 0.032);
      body.connect(lp);
      body.start(t0);
      body.stop(tEnd + 0.015);

      const h2 = ctx.createOscillator();
      const h2g = ctx.createGain();
      h2.type = 'sawtooth';
      h2.frequency.setValueAtTime(this.clampHz(hz * 2), t0);
      h2g.gain.setValueAtTime(0.32, t0);
      h2g.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.38);
      h2.connect(h2g).connect(lp);
      h2.start(t0);
      h2.stop(t0 + dur * 0.4 + 0.015);

      const h3 = ctx.createOscillator();
      const h3g = ctx.createGain();
      h3.type = 'sine';
      h3.frequency.setValueAtTime(this.clampHz(hz * 3), t0);
      h3g.gain.setValueAtTime(0.18, t0);
      h3g.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.22);
      h3.connect(h3g).connect(lp);
      h3.start(t0);
      h3.stop(t0 + dur * 0.25 + 0.015);
      return;
    }

    if (preset.style === 'harp-bell') {
      // Warm lo-fi Rhodes electric keys (sine fundamental + fast-decaying 2nd harmonic)
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(Math.min(2000, this.clampHz(preset.filterStartHz)), t0);
      flt.frequency.exponentialRampToValueAtTime(this.clampHz(preset.filterEndHz), tEnd);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, tEnd);
      flt.connect(g).connect(duckBus);
      this.tapReverb(ctx, g, revSend, 0.22, t0);

      const fund = ctx.createOscillator();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(hz, t0);
      fund.connect(flt);
      fund.start(t0);
      fund.stop(tEnd + 0.015);

      const tine = ctx.createOscillator();
      const tg = ctx.createGain();
      tine.type = 'triangle';
      tine.frequency.setValueAtTime(this.clampHz(hz * 2), t0);
      tg.gain.setValueAtTime(0.26, t0);
      tg.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.34);
      tine.connect(tg).connect(flt);
      tine.start(t0);
      tine.stop(tEnd + 0.015);
      return;
    }

    // Warm studio synth pluck / dreamwave-arp / staccato-strings (ZERO square waves!)
    const isStereoArp = preset.style === 'dreamwave-arp' || preset.style === 'staccato-strings';
    const arpPan =
      preset.style === 'dreamwave-arp'
        ? step % 4 < 2
          ? -0.34
          : 0.34
        : preset.style === 'staccato-strings'
          ? pitchPan * 0.7
          : 0;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.setValueAtTime(Math.min(1.8, preset.filterQ), t0);
    flt.frequency.setValueAtTime(Math.min(2200, this.clampHz(preset.filterStartHz)), t0);
    flt.frequency.exponentialRampToValueAtTime(this.clampHz(preset.filterEndHz), tEnd);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + (preset.style === 'staccato-strings' ? 0.014 : 0.006));
    g.gain.exponentialRampToValueAtTime(0.0008, tEnd);
    flt.connect(g);
    this.connectPanned(ctx, g, duckBus, isStereoArp ? arpPan : 0, t0);
    this.tapReverb(ctx, g, revSend, isStereoArp ? 0.28 : 0.22, t0);
    if (delaySend && delayAmt > 0.01) {
      this.tapReverb(ctx, g, delaySend, delayAmt * 0.65, t0);
    }

    const tri = ctx.createOscillator();
    tri.type = 'triangle';
    if (preset.style === 'western-pluck') {
      tri.frequency.setValueAtTime(this.clampHz(hz * 1.02), t0);
      tri.frequency.exponentialRampToValueAtTime(hz, t0 + 0.011);
    } else {
      tri.frequency.setValueAtTime(hz, t0);
    }
    tri.connect(flt);
    tri.start(t0);
    tri.stop(tEnd + 0.015);

    const saw = ctx.createOscillator();
    const sg = ctx.createGain();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(hz, t0);
    saw.detune.setValueAtTime(preset.style === 'staccato-strings' ? 7 : 4, t0);
    sg.gain.setValueAtTime(preset.style === 'staccato-strings' ? 0.56 : 0.45, t0);
    saw.connect(sg).connect(flt);
    saw.start(t0);
    saw.stop(tEnd + 0.015);
  }

  private synthLead(
    ctx: AudioContext,
    trackBus: GainNode,
    revSend: GainNode | null,
    now: number,
    stepSec: number,
    preset: LeadPreset,
    leadMidi: number,
    durSteps: number,
    intensity: number,
    gainScale = 1.0,
    filterOpen = 1.0,
    delaySend: GainNode | null = null,
    delayAmt = 0
  ): void {
    if (gainScale <= 0.01) return;
    const dur = Math.max(0.11, durSteps * stepSec * 0.94);
    const hz = this.clampHz(midiToHz(leadMidi));
    const peak = Math.max(0.002, preset.baseGain * (intensity >= 2 ? 1.04 : 0.86) * gainScale);
    const t0 = now;
    const tEnd = t0 + dur;

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    const startCut = Math.min(2650, this.clampHz(preset.filterStartHz * filterOpen));
    const endCut = Math.min(startCut, this.clampHz(preset.filterEndHz * filterOpen));

    if (preset.style === 'boss-choir-brass' || preset.style === 'epic-horn') {
      flt.Q.setValueAtTime(1.4, t0);
      flt.frequency.setValueAtTime(preset.style === 'epic-horn' ? 460 : 580, t0);
      flt.frequency.exponentialRampToValueAtTime(startCut, t0 + 0.055);
      flt.frequency.exponentialRampToValueAtTime(endCut, tEnd);
    } else {
      flt.Q.setValueAtTime(
        preset.style === 'reactor-lead' || preset.style === 'outlaw-guitar' ? 1.5 : 1.05,
        t0
      );
      flt.frequency.setValueAtTime(startCut, t0);
      flt.frequency.exponentialRampToValueAtTime(endCut, tEnd);
    }

    const attack =
      preset.style === 'warm-flute' ||
      preset.style === 'sky-bell-lead' ||
      preset.style === 'noir-flute' ||
      preset.style === 'dizi-flute'
        ? Math.min(0.036, dur * 0.24)
        : preset.style === 'felt-melody'
          ? 0.012
          : 0.018;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0.001, t0);
    lg.gain.linearRampToValueAtTime(peak, t0 + attack);
    lg.gain.exponentialRampToValueAtTime(0.0008, tEnd);

    const isAlbumLead =
      preset.style === 'noir-flute' ||
      preset.style === 'felt-melody' ||
      preset.style === 'dreamwave-lead' ||
      preset.style === 'dizi-flute' ||
      preset.style === 'epic-horn';

    // Lead stays clear above kick sidechain on trackBus + lush stereo reverb & optional tape delay
    flt.connect(lg);
    this.connectPanned(ctx, lg, trackBus, isAlbumLead ? -0.08 : 0, t0);
    this.tapReverb(ctx, lg, revSend, isAlbumLead ? 0.32 : 0.26, t0);
    if (delaySend && delayAmt > 0.01) {
      this.tapReverb(ctx, lg, delaySend, delayAmt * 0.55, t0);
    }

    const det = preset.detuneCents;
    const isSoftLead =
      preset.style === 'warm-flute' ||
      preset.style === 'sky-bell-lead' ||
      preset.style === 'noir-flute' ||
      preset.style === 'dizi-flute' ||
      preset.style === 'felt-melody';
    const pair: readonly (readonly [OscillatorType, number])[] = isSoftLead
      ? [
          ['sine', -det],
          ['triangle', det],
        ]
      : [
          ['triangle', -det],
          ['sawtooth', det],
        ];

    // Expressive analog vibrato LFO on sustained notes >= 3 steps
    let vibOut: GainNode | null = null;
    if (durSteps >= 3) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(preset.style === 'dizi-flute' ? 5.5 : 5.1, t0);
      lfoGain.gain.setValueAtTime(0.001, t0);
      lfoGain.gain.linearRampToValueAtTime(
        preset.style === 'dizi-flute' ? 7.0 : 5.0,
        t0 + Math.min(0.16, dur * 0.36)
      );
      lfo.connect(lfoGain);
      lfo.start(t0);
      lfo.stop(tEnd + 0.02);
      vibOut = lfoGain;
    }

    for (const [wave, detune] of pair) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      if (preset.style === 'outlaw-guitar' || preset.style === 'dreamwave-lead') {
        osc.frequency.setValueAtTime(this.clampHz(hz * 0.99), t0);
        osc.frequency.exponentialRampToValueAtTime(hz, t0 + 0.022);
      } else if (preset.style === 'dizi-flute' && durSteps >= 4) {
        // Traditional expressive Chinese flute upward scoop ornament
        osc.frequency.setValueAtTime(this.clampHz(hz * 0.982), t0);
        osc.frequency.exponentialRampToValueAtTime(hz, t0 + 0.038);
      } else {
        osc.frequency.setValueAtTime(hz, t0);
      }
      osc.detune.setValueAtTime(detune, t0);
      if (vibOut) {
        vibOut.connect(osc.detune);
      }
      osc.connect(flt);
      osc.start(t0);
      osc.stop(tEnd + 0.02);
    }

    // Dizi / Noir-flute organic breath air-jet onset
    if ((preset.style === 'dizi-flute' || preset.style === 'noir-flute') && this.noiseBuf) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(preset.style === 'dizi-flute' ? 2350 : 1850, t0);
      bp.Q.setValueAtTime(2.6, t0);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0006, t0);
      bg.gain.linearRampToValueAtTime(peak * (preset.style === 'dizi-flute' ? 0.36 : 0.22), t0 + 0.018);
      bg.gain.exponentialRampToValueAtTime(0.0005, t0 + Math.min(0.09, dur * 0.35));
      breath.connect(bp).connect(bg).connect(trackBus);
      breath.start(t0);
      breath.stop(t0 + Math.min(0.11, dur * 0.4));
    }

    // Epic French horn lower-octave symphonic weight
    if (preset.style === 'epic-horn') {
      const subHorn = ctx.createOscillator();
      const shg = ctx.createGain();
      subHorn.type = 'sawtooth';
      subHorn.frequency.setValueAtTime(this.clampHz(hz * 0.5), t0);
      shg.gain.setValueAtTime(0.36, t0);
      subHorn.connect(shg).connect(flt);
      subHorn.start(t0);
      subHorn.stop(tEnd + 0.02);
    }

    // Celestial harmonic bell shimmer for sky-bell-lead & felt-melody
    if (preset.style === 'sky-bell-lead' || preset.style === 'felt-melody') {
      const shimmer = ctx.createOscillator();
      const sg = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(this.clampHz(hz * 2), t0);
      sg.gain.setValueAtTime(peak * (preset.style === 'felt-melody' ? 0.2 : 0.24), t0);
      sg.gain.exponentialRampToValueAtTime(0.0008, t0 + Math.min(0.11, dur * 0.38));
      shimmer.connect(sg).connect(trackBus);
      this.tapReverb(ctx, sg, revSend, 0.28, t0);
      shimmer.start(t0);
      shimmer.stop(t0 + Math.min(0.13, dur * 0.42) + 0.01);
    }
  }

  private synthCounter(
    ctx: AudioContext,
    duckBus: GainNode,
    revSend: GainNode | null,
    delaySend: GainNode | null,
    now: number,
    stepSec: number,
    style: CounterStyle,
    baseGain: number,
    midi: number,
    durSteps: number,
    gainScale: number,
    delayAmt: number
  ): void {
    if (gainScale <= 0.01) return;
    const dur = Math.max(0.14, durSteps * stepSec * 0.94);
    const hz = this.clampHz(midiToHz(midi));
    const peak = Math.max(0.0015, baseGain * gainScale);
    const t0 = now;
    const tEnd = t0 + dur;

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    const g = ctx.createGain();

    if (style === 'bell-chime' || style === 'guzheng-harm') {
      flt.frequency.setValueAtTime(2800, t0);
      flt.frequency.exponentialRampToValueAtTime(920, tEnd);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, tEnd);

      const c1 = ctx.createOscillator();
      c1.type = 'sine';
      c1.frequency.setValueAtTime(hz, t0);
      c1.connect(flt);
      c1.start(t0);
      c1.stop(tEnd + 0.02);

      const c2 = ctx.createOscillator();
      const c2g = ctx.createGain();
      c2.type = 'triangle';
      c2.frequency.setValueAtTime(this.clampHz(hz * 2), t0);
      c2g.gain.setValueAtTime(0.28, t0);
      c2g.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.42);
      c2.connect(c2g).connect(flt);
      c2.start(t0);
      c2.stop(t0 + dur * 0.45 + 0.015);
    } else {
      const isBowed = style === 'soft-strings' || style === 'cello-counter';
      flt.frequency.setValueAtTime(isBowed ? 620 : 1850, t0);
      if (isBowed) {
        flt.frequency.exponentialRampToValueAtTime(1550, t0 + Math.min(0.28, dur * 0.45));
        flt.frequency.exponentialRampToValueAtTime(720, tEnd);
      } else {
        flt.frequency.exponentialRampToValueAtTime(840, tEnd);
      }
      const atk = isBowed ? Math.min(0.14, dur * 0.35) : 0.016;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0008, tEnd);

      const pair: readonly (readonly [OscillatorType, number])[] =
        style === 'cello-counter' || style === 'synth-counter'
          ? [
              ['triangle', -6],
              ['sawtooth', 6],
            ]
          : [
              ['triangle', -5],
              ['sine', 5],
            ];
      for (const [wave, det] of pair) {
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(hz, t0);
        osc.detune.setValueAtTime(det, t0);
        osc.connect(flt);
        osc.start(t0);
        osc.stop(tEnd + 0.02);
      }
    }

    flt.connect(g);
    this.connectPanned(ctx, g, duckBus, 0.34, t0);
    this.tapReverb(ctx, g, revSend, 0.36, t0);
    if (delaySend && delayAmt > 0.01) {
      this.tapReverb(ctx, g, delaySend, delayAmt * 0.5, t0);
    }
  }

  /**
   * V11.3.1 + V14: Zero-asset dynamic Web Audio procedural soundtrack engine.
   * Supports both classic 8-bar adaptive loops and V14 full-length 56–80 bar
   * multi-section stereo studio compositions with counter-melody, ping-pong delay,
   * and sample-accurate `scheduledTime` lookahead.
   */
  public playMusicStep(
    stepIdx: number,
    intensity: number,
    heavyMode = false,
    trackId: MusicTrackId = 'plaza-synthwave',
    scheduledTime?: number
  ): void {
    if (!this.enabled || this.musicVolume <= 0.001 || !this.ctx || this.ctx.state !== 'running') {
      return;
    }
    const audio = this.ensure();
    if (!audio || !this.musicBus) return;
    const { ctx } = audio;
    const now =
      scheduledTime !== undefined && Number.isFinite(scheduledTime)
        ? Math.max(ctx.currentTime + 0.004, scheduledTime)
        : ctx.currentTime + 0.005;

    const score = getMusicTrackScore(trackId);
    const stepSec = 60 / score.meta.bpm / 4;

    if (!this.activeTrackBus || !this.activeDuckBus || this.activeTrackId !== trackId) {
      this.stopMusicFadeOut(0.075);
      const nextTrackBus = ctx.createGain();
      nextTrackBus.gain.setValueAtTime(0.001, now);
      nextTrackBus.gain.linearRampToValueAtTime(1.0, now + 0.045);
      nextTrackBus.connect(this.musicBus);

      const nextDuckBus = ctx.createGain();
      nextDuckBus.gain.setValueAtTime(1.0, now);
      nextDuckBus.connect(nextTrackBus);

      let nextRevSend: GainNode | null = null;
      if (this.reverbSend) {
        nextRevSend = ctx.createGain();
        nextRevSend.gain.setValueAtTime(1.0, now);
        nextRevSend.connect(this.reverbSend);
      }

      let nextDelaySend: GainNode | null = null;
      let nextDelayFb: GainNode | null = null;
      if (score.arrangement?.delaySteps) {
        const built = this.buildTrackStereoDelay(
          ctx,
          nextTrackBus,
          nextRevSend,
          stepSec * score.arrangement.delaySteps,
          score.arrangement.delayFeedback ?? 0.28,
          now
        );
        if (built) {
          nextDelaySend = built.send;
          nextDelayFb = built.fbGain;
        }
      }

      this.activeTrackBus = nextTrackBus;
      this.activeDuckBus = nextDuckBus;
      this.activeReverbSend = nextRevSend;
      this.activeDelaySend = nextDelaySend;
      this.activeDelayFeedback = nextDelayFb;
      this.activeTrackId = trackId;
      this.duckReleaseTime = 0;
    }
    const trackBus = this.activeTrackBus;
    const duckBus = this.activeDuckBus;
    const revSend = this.activeReverbSend;
    const delaySend = this.activeDelaySend;

    const safeIdx = Number.isFinite(stepIdx) ? Math.floor(stepIdx) : 0;

    // V14 Multi-Section Full-Length Album Playback Path (56..80 bars)
    const arr = score.arrangement;
    if (arr && arr.sequence.length > 0) {
      const totalSteps = arr.sequence.length * 128;
      const pos = ((safeIdx % totalSteps) + totalSteps) % totalSteps;
      const sectionIdx = Math.floor(pos / 128);
      const sectionId = arr.sequence[sectionIdx] ?? arr.sequence[0];
      const section = arr.sections[sectionId];
      if (section) {
        const step128 = pos % 128;
        const bar = Math.floor(step128 / 16); // 0..7
        const step = step128 % 16; // 0..15
        const isBeat = step % 4 === 0;

        // Subtle dynamic combat energy lift while preserving full melody even on Title screen!
        const combatLift = heavyMode ? 1.12 : intensity >= 2 ? 1.07 : intensity >= 1 ? 1.02 : 0.94;
        const rootMidi = section.barRoots[bar];
        const chord = section.barChords[bar];
        const arpScale = section.barArps[bar];
        const filterOpen = (section.filterOpen ?? 1.0) * (heavyMode ? 1.06 : 1.0);
        const delayAmt = section.delaySend ?? 0.35;

        // Subtle organic ambience bed on every bar start
        if (arr.ambienceKind && arr.ambienceGain && step === 0) {
          this.synthAmbiencePulse(ctx, trackBus, now, stepSec * 16, arr.ambienceKind, arr.ambienceGain);
        }

        // Section riser swell across final bar leading into Chorus / Climax
        if (section.riserOnEnd && bar === 7 && step === 0) {
          this.synthRiser(ctx, trackBus, revSend, now, stepSec * 16, rootMidi);
        }

        // Resonant concert/war taiko on section downbeats
        if (section.taikoAccent && bar % 2 === 0 && step === 0) {
          this.synthTaiko(ctx, trackBus, revSend, now, combatLift * (section.drumVariant === 'off' ? 0.65 : 1.0));
        }

        // Channel 1: Kick Drum shaped by section drumVariant
        let kickVel = 0;
        let isTurnaroundKick = false;
        if (section.drumVariant !== 'off' && section.kickScale > 0.01) {
          if (section.drumVariant === 'minimal') {
            kickVel = step === 0 ? 0.82 : 0;
          } else if (section.drumVariant === 'half') {
            kickVel = step === 0 ? 0.92 : step === 10 ? 0.72 : 0;
          } else {
            kickVel = score.kick.steps[step] ?? 0;
            if ((section.drumVariant === 'full' || section.drumVariant === 'build' || intensity >= 1) && score.kick.layer1Steps) {
              kickVel = Math.max(kickVel, score.kick.layer1Steps[step] ?? 0);
            }
            if ((section.drumVariant === 'full' || intensity >= 2 || heavyMode) && score.kick.layer2Steps) {
              kickVel = Math.max(kickVel, score.kick.layer2Steps[step] ?? 0);
            }
            if (score.kick.turnaroundBars && score.kick.turnaroundSteps && score.kick.turnaroundBars.includes(bar)) {
              const tVel = score.kick.turnaroundSteps[step] ?? 0;
              if (tVel > kickVel) {
                kickVel = tVel;
                isTurnaroundKick = true;
              }
            }
          }
          kickVel *= section.kickScale * combatLift;
        }
        if (kickVel > 0.01) {
          this.synthKick(ctx, trackBus, duckBus, now, stepSec, score.kick, kickVel, isTurnaroundKick);
        }

        // Channel 2: Snare / Rim / Build Roll
        let snareVel = 0;
        let isSnareFill = false;
        if (section.drumVariant !== 'off' && section.drumVariant !== 'minimal' && section.snareScale > 0.01) {
          if (section.drumVariant === 'half') {
            snareVel = step === 8 ? 0.85 : 0;
          } else {
            snareVel = score.snare.steps[step] ?? 0;
            if ((section.drumVariant === 'full' || section.drumVariant === 'build' || intensity >= 1) && score.snare.layer1Steps) {
              snareVel = Math.max(snareVel, score.snare.layer1Steps[step] ?? 0);
            }
            if (section.drumVariant === 'build' && bar === 7) {
              // Accelerating 1-bar build roll into Chorus
              const buildRoll = [0.5, 0, 0.56, 0, 0.62, 0, 0.68, 0, 0.74, 0, 0.8, 0.66, 0.86, 0.76, 0.92, 0.98];
              const bVel = buildRoll[step] ?? 0;
              if (bVel > snareVel) {
                snareVel = bVel;
                isSnareFill = true;
              }
            } else if (
              section.drumVariant === 'full' &&
              score.snare.fillBars &&
              score.snare.fillSteps &&
              score.snare.fillBars.includes(bar)
            ) {
              const fVel = score.snare.fillSteps[step] ?? 0;
              if (fVel > snareVel) {
                snareVel = fVel;
                isSnareFill = true;
              }
            }
          }
          snareVel *= section.snareScale * combatLift;
        }
        if (snareVel > 0.01) {
          this.synthSnare(ctx, trackBus, revSend, now, stepSec, score.snare, snareVel, isSnareFill);
        }

        // Channel 3: Stereo Hi-Hat / Shaker + Section Crash
        let hatVel = 0;
        if (section.hatScale > 0.01) {
          hatVel = score.hat.steps[step] ?? 0;
          if ((section.drumVariant === 'full' || section.drumVariant === 'build' || intensity >= 1) && score.hat.layer1Steps) {
            hatVel = Math.max(hatVel, score.hat.layer1Steps[step] ?? 0);
          }
          if ((section.drumVariant === 'full' || intensity >= 2) && score.hat.layer2Steps) {
            hatVel = Math.max(hatVel, score.hat.layer2Steps[step] ?? 0);
          }
          hatVel *= section.hatScale;
        }
        const triggerCrash = Boolean(section.crashOnStart) && bar === 0 && step === 0;
        if (hatVel > 0.01 || triggerCrash) {
          const hatPan = step % 2 === 0 ? -0.22 : 0.22;
          this.synthHat(ctx, trackBus, revSend, now, stepSec, score.hat, hatVel, triggerCrash, hatPan);
        }

        // Channel 4: Bassline
        if (section.bassScale > 0.01) {
          const bassStep = (section.bassSteps ?? score.bass.steps)[step];
          if (bassStep) {
            this.synthBass(
              ctx,
              duckBus,
              now,
              stepSec,
              score.bass,
              rootMidi,
              bassStep,
              isBeat,
              heavyMode,
              section.bassScale
            );
          }
        }

        // Channel 5: Wide Stereo Pads / Strings / Rhodes
        if (section.padScale > 0.01 && score.pad.triggerSteps.includes(step)) {
          this.synthPad(
            ctx,
            duckBus,
            revSend,
            now,
            stepSec,
            score.pad,
            chord,
            section.padScale,
            filterOpen
          );
        }

        // Channel 6: Stereo Arpeggio / Piano / Guzheng / Rhodes Keys
        if (section.arpScale > 0.01) {
          const pat = section.arpPattern ?? score.arp.pattern;
          const arpIdx = pat[step] ?? -1;
          if (arpIdx >= 0 && arpIdx < arpScale.length) {
            this.synthArp(
              ctx,
              duckBus,
              revSend,
              now,
              stepSec,
              score.arp,
              arpScale[arpIdx],
              intensity,
              section.arpScale,
              delaySend,
              delayAmt,
              step
            );
          }
        }

        // Channel 7: Expressive Singing Lead Melody (always plays according to song arrangement!)
        if (section.leadScale > 0.01 && section.leadNotes) {
          const entry = section.leadNotes[step128];
          if (entry) {
            const noteVel = entry.length >= 3 ? (entry[2] ?? 1.0) : 1.0;
            this.synthLead(
              ctx,
              trackBus,
              revSend,
              now,
              stepSec,
              score.lead,
              entry[0],
              entry[1],
              intensity,
              section.leadScale * noteVel,
              filterOpen,
              delaySend,
              delayAmt
            );
          }
        }

        // Channel 8: Polyphonic Counter-Melody / Harmony Voice
        if (section.counterScale > 0.01 && section.counterNotes) {
          const cEntry = section.counterNotes[step128];
          if (cEntry) {
            const cVel = cEntry.length >= 3 ? (cEntry[2] ?? 1.0) : 1.0;
            this.synthCounter(
              ctx,
              duckBus,
              revSend,
              delaySend,
              now,
              stepSec,
              arr.counterStyle,
              arr.counterBaseGain,
              cEntry[0],
              cEntry[1],
              section.counterScale * cVel,
              delayAmt
            );
          }
        }
        return;
      }
    }

    // Classic V11.3.1 8-Bar Adaptive Loop Path (preserved 100% identically for original 8 tracks)
    const step128 = ((safeIdx % 128) + 128) % 128;
    const bar = Math.floor(step128 / 16); // 0..7
    const step = step128 % 16; // 0..15
    const isBeat = step % 4 === 0;
    const layer1Active = intensity >= 1 || heavyMode;
    const layer2Active = intensity >= 2 || heavyMode;

    const rootMidi = score.barRoots[bar];
    const chord = score.barChords[bar];
    const arpScale = score.barArps[bar];

    // Channel 1: Kick Drum (dry on trackBus + sidechain pump on duckBus)
    let kickVel = score.kick.steps[step] ?? 0;
    if (layer1Active && score.kick.layer1Steps) {
      kickVel = Math.max(kickVel, score.kick.layer1Steps[step] ?? 0);
    }
    if (layer2Active && score.kick.layer2Steps) {
      kickVel = Math.max(kickVel, score.kick.layer2Steps[step] ?? 0);
    }
    let isTurnaroundKick = false;
    if (
      score.kick.turnaroundBars &&
      score.kick.turnaroundSteps &&
      score.kick.turnaroundBars.includes(bar)
    ) {
      const tVel = score.kick.turnaroundSteps[step] ?? 0;
      if (tVel > kickVel) {
        kickVel = tVel;
        isTurnaroundKick = true;
      }
    }
    if (kickVel > 0.01) {
      this.synthKick(ctx, trackBus, duckBus, now, stepSec, score.kick, kickVel, isTurnaroundKick);
    }

    // Channel 2: Studio Snare / Clap (dry on trackBus + 0.18 reverb glue)
    let snareVel = score.snare.steps[step] ?? 0;
    if (layer1Active && score.snare.layer1Steps) {
      snareVel = Math.max(snareVel, score.snare.layer1Steps[step] ?? 0);
    }
    if (layer2Active && score.snare.layer2Steps) {
      snareVel = Math.max(snareVel, score.snare.layer2Steps[step] ?? 0);
    }
    let isSnareFill = false;
    if (
      layer2Active &&
      score.snare.fillBars &&
      score.snare.fillSteps &&
      score.snare.fillBars.includes(bar)
    ) {
      const fVel = score.snare.fillSteps[step] ?? 0;
      if (fVel > snareVel) {
        snareVel = fVel;
        isSnareFill = true;
      }
    }
    if (snareVel > 0.01) {
      this.synthSnare(ctx, trackBus, revSend, now, stepSec, score.snare, snareVel, isSnareFill);
    }

    // Channel 3: Silky Hi-Hat / Shaker (dry on trackBus + 0.06 reverb air)
    let hatVel = score.hat.steps[step] ?? 0;
    if (layer1Active && score.hat.layer1Steps) {
      hatVel = Math.max(hatVel, score.hat.layer1Steps[step] ?? 0);
    }
    if (layer2Active && score.hat.layer2Steps) {
      hatVel = Math.max(hatVel, score.hat.layer2Steps[step] ?? 0);
    }
    const triggerCrash =
      Boolean(score.hat.crashOnSection) && layer2Active && step === 0 && (bar === 0 || bar === 4);
    if (hatVel > 0.01 || triggerCrash) {
      this.synthHat(ctx, trackBus, revSend, now, stepSec, score.hat, hatVel, triggerCrash);
    }

    // Channel 4: Groove-Locked Bassline (dry on duckBus, pumps smoothly around kick)
    const bassStep = score.bass.steps[step];
    if (bassStep) {
      this.synthBass(ctx, duckBus, now, stepSec, score.bass, rootMidi, bassStep, isBeat, heavyMode);
    }

    // Channel 5: Warm Juno Pads / Chords (duckBus + 0.28 reverb wash)
    const activePadTriggers =
      layer2Active && bar >= 4 && score.pad.intenseTriggerSteps
        ? score.pad.intenseTriggerSteps
        : score.pad.triggerSteps;
    if (activePadTriggers.includes(step)) {
      this.synthPad(ctx, duckBus, revSend, now, stepSec, score.pad, chord);
    }

    // Channel 6 (Adaptive Layer 1): Sparse Electric Keys / Pluck Arp (duckBus + 0.22 reverb)
    if (layer1Active) {
      const arpIdx = score.arp.pattern[step] ?? -1;
      if (arpIdx >= 0 && arpIdx < arpScale.length) {
        this.synthArp(ctx, duckBus, revSend, now, stepSec, score.arp, arpScale[arpIdx], intensity);
      }
    }

    // Channel 7 (Adaptive Layer 2): Expressive Vibrato Analog Lead Hook (trackBus + 0.26 reverb)
    if (layer2Active) {
      const leadEntry = score.lead.notes[step128];
      if (leadEntry) {
        this.synthLead(
          ctx,
          trackBus,
          revSend,
          now,
          stepSec,
          score.lead,
          leadEntry[0],
          leadEntry[1],
          intensity
        );
      }
    }
  }

  /** V9 Backward-Compatible Pulse Helper (delegates downbeat/offbeat to active track groove) */
  public playBeatPulse(isDownbeat: boolean, trackId: MusicTrackId = 'plaza-synthwave'): void {
    this.playMusicStep(isDownbeat ? 0 : 2, 0, false, trackId);
  }

  /** V11.3.1: Crisp harmonic chord sting tuned to the active track's rootMidi & scaleIntervals */
  public playBeatFlowLock(trackId: MusicTrackId = 'plaza-synthwave'): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const meta = getMusicTrackMeta(trackId);
    const scale = meta.scaleIntervals;
    const thirdSemi = scale.includes(4) ? 4 : scale.includes(3) ? 3 : scale[1] ?? 3;
    const fifthSemi = scale.includes(7) ? 7 : scale[Math.min(3, scale.length - 1)] ?? 7;
    const chordMidis = [
      meta.rootMidi + 12,
      meta.rootMidi + 12 + thirdSemi,
      meta.rootMidi + 12 + fifthSemi,
      meta.rootMidi + 24,
    ];

    chordMidis.forEach((midi, idx) => {
      const t0 = now + idx * 0.016;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === chordMidis.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(this.clampHz(midiToHz(midi)), t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.044, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.16);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.17);
    });
  }

  /** V11.3.1: ROBOBEAT musical ON-BEAT chime harmonized to the active track's key & scale */
  public playBeatHit(streak: number, trackId: MusicTrackId = 'plaza-synthwave'): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const meta = getMusicTrackMeta(trackId);
    const scale = meta.scaleIntervals.length > 0 ? meta.scaleIntervals : [0, 3, 5, 7, 10];
    const spanLen = scale.length + Math.min(3, scale.length);
    const safeStreak = Number.isFinite(streak) ? Math.floor(streak) : 1;
    const idx = Math.max(0, safeStreak - 1) % spanLen;
    const octave = Math.floor(idx / scale.length);
    const semi = scale[idx % scale.length] + octave * 12;
    const baseMidi = meta.rootMidi + 12 + semi;
    const startHz = this.clampHz(midiToHz(baseMidi));
    const endHz = this.clampHz(midiToHz(baseMidi + 7));

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.075);
    g.gain.setValueAtTime(0.062, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** V10: SUPERHOT Bullet Time crystalline slow-down / snap-back whoosh */
  public playBulletTimeShift(slowing: boolean): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    if (slowing) {
      sub.frequency.setValueAtTime(185, now);
      sub.frequency.exponentialRampToValueAtTime(46, now + 0.24);
    } else {
      sub.frequency.setValueAtTime(72, now);
      sub.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    }
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(slowing ? 0.11 : 0.085, now + 0.018);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + (slowing ? 0.26 : 0.16));
    sub.connect(sg).connect(out);
    sub.start(now);
    sub.stop(now + (slowing ? 0.28 : 0.18));

    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'triangle';
    if (slowing) {
      chime.frequency.setValueAtTime(1520, now);
      chime.frequency.exponentialRampToValueAtTime(640, now + 0.22);
    } else {
      chime.frequency.setValueAtTime(720, now);
      chime.frequency.exponentialRampToValueAtTime(1680, now + 0.13);
    }
    cg.gain.setValueAtTime(0.055, now);
    cg.gain.exponentialRampToValueAtTime(0.0008, now + (slowing ? 0.24 : 0.15));
    chime.connect(cg).connect(out);
    chime.start(now);
    chime.stop(now + (slowing ? 0.26 : 0.17));
  }

  /** V10: Neon White Weapon Discard movement skill SFX (blast-jump / phantom-dash / meteor-slam) */
  public playDiscardBoost(kind: DiscardSkillId): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (kind === 'blast-jump') {
      const clipper = this.createSoftClipper(ctx);
      const boomLp = this.createWarmLowpass(ctx, 640, 120, 0.28, now, 0.9);
      const boom = ctx.createOscillator();
      const bg = ctx.createGain();
      boom.type = 'sawtooth';
      boom.frequency.setValueAtTime(155, now);
      boom.frequency.exponentialRampToValueAtTime(36, now + 0.28);
      bg.gain.setValueAtTime(0.3, now);
      bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);
      boom.connect(boomLp).connect(bg).connect(clipper).connect(out);
      this.tapSfxReverb(ctx, bg, 0.22, now);
      boom.start(now);
      boom.stop(now + 0.32);

      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(520, now);
        bp.frequency.exponentialRampToValueAtTime(2600, now + 0.24);
        bp.Q.setValueAtTime(1.6, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.2, now);
        ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
        src.connect(bp).connect(ng).connect(out);
        src.start(now);
        src.stop(now + 0.28);
      }
      return;
    }

    if (kind === 'phantom-dash') {
      const dashLp = this.createWarmLowpass(ctx, 2600, 620, 0.17, now, 1.1);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1680, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      osc.connect(dashLp).connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.2);

      const ping = ctx.createOscillator();
      const pg = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1320, now + 0.02);
      ping.frequency.exponentialRampToValueAtTime(2640, now + 0.14);
      pg.gain.setValueAtTime(0.09, now + 0.02);
      pg.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
      ping.connect(pg).connect(out);
      ping.start(now + 0.02);
      ping.stop(now + 0.18);
      return;
    }

    // meteor-slam
    const slamClip = this.createSoftClipper(ctx);
    const slamLp = this.createWarmLowpass(ctx, 780, 110, 0.34, now, 0.95);
    const slam = ctx.createOscillator();
    const sg = ctx.createGain();
    slam.type = 'sawtooth';
    slam.frequency.setValueAtTime(240, now);
    slam.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    sg.gain.setValueAtTime(0.32, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
    slam.connect(slamLp).connect(sg).connect(slamClip).connect(out);
    this.tapSfxReverb(ctx, sg, 0.24, now);
    slam.start(now);
    slam.stop(now + 0.38);

    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(660, now);
    ring.frequency.exponentialRampToValueAtTime(1180, now + 0.18);
    rg.gain.setValueAtTime(0.09, now);
    rg.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
    ring.connect(rg).connect(out);
    ring.start(now);
    ring.stop(now + 0.24);
  }

  /** V10: Dramatic Sky Core / Train Engine Core shatter resonance */
  public playObjectiveBreak(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const subClip = this.createSoftClipper(ctx);
    const subLp = this.createWarmLowpass(ctx, 560, 100, 0.45, now, 0.95);
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.45);
    sg.gain.setValueAtTime(0.3, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
    sub.connect(subLp).connect(sg).connect(subClip).connect(out);
    this.tapSfxReverb(ctx, sg, 0.26, now);
    sub.start(now);
    sub.stop(now + 0.5);

    [880, 1318.5, 1760, 2637].forEach((hz, i) => {
      const t0 = now + i * 0.032;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.82, t0 + 0.26);
      g.gain.setValueAtTime(0.095, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.3);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.32);
    });
  }

  /** V10: Urgent Train Heist self-destruct klaxon pulse */
  public playTrainAlarm(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [0, 0.24].forEach((offset) => {
      const t0 = now + offset;
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(660, t0);
      osc.frequency.exponentialRampToValueAtTime(460, t0 + 0.18);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1100, t0);
      flt.Q.setValueAtTime(2.0, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.085, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.2);
      osc.connect(flt).connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  }

  /** V10: Heroic triumphant synth victory chord (extra sparkle for Speedrun ACE!) */
  public playVictoryFanfare(isAce = false): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const notes = isAce
      ? [587.33, 739.99, 880, 1174.66, 1479.98, 1760]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((hz, i) => {
      const t0 = now + i * 0.068;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i >= 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(i >= 3 ? 0.11 : 0.095, t0 + 0.024);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.56);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
  }

  /** V10: Whooshing Sky-Island updraft wind gust launch */
  public playUpdraftBoost(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(2400, now + 0.32);
      bp.Q.setValueAtTime(2.4, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.16, now + 0.04);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
      src.connect(bp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + 0.38);
    }

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.3);
    og.gain.setValueAtTime(0.001, now);
    og.gain.linearRampToValueAtTime(0.09, now + 0.03);
    og.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    osc.connect(og).connect(out);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  private stopJiahaoVoice(): void {
    const src = this.activeJiahaoVoice;
    const gain = this.activeJiahaoVoiceGain;
    this.activeJiahaoVoice = null;
    this.activeJiahaoVoiceGain = null;
    if (src) {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // already stopped
      }
      try {
        src.disconnect();
      } catch {
        // ignore
      }
    }
    if (gain) {
      try {
        gain.disconnect();
      } catch {
        // ignore
      }
    }
  }

  private decodeJiahaoVoiceBuffer(ctx: AudioContext, key: JiahaoVoiceKey): Promise<AudioBuffer | null> {
    const cached = this.jiahaoVoiceBuffers[key];
    if (cached) return Promise.resolve(cached);
    const pending = this.jiahaoVoicePending[key];
    if (pending) return pending;
    if (typeof atob !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }
    const b64 = JIAHAO_VOICE_BASE64[key];
    if (!b64) return Promise.resolve(null);

    const task = new Promise<AudioBuffer | null>((resolve) => {
      try {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const arrayBuf = bytes.buffer.slice(0);
        let settled = false;
        const finish = (buf: AudioBuffer | null) => {
          if (settled) return;
          settled = true;
          if (buf && this.ctx === ctx) {
            this.jiahaoVoiceBuffers[key] = buf;
          }
          delete this.jiahaoVoicePending[key];
          resolve(buf);
        };
        const maybePromise = ctx.decodeAudioData(
          arrayBuf,
          (decoded) => finish(decoded),
          () => finish(null)
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          void maybePromise.then(
            (decoded) => finish(decoded),
            () => finish(null)
          );
        }
      } catch {
        delete this.jiahaoVoicePending[key];
        resolve(null);
      }
    });
    this.jiahaoVoicePending[key] = task;
    return task;
  }

  public setJiahaoVoicesEnabled(enabled: boolean): void {
    this.jiahaoVoicesEnabled = Boolean(enabled);
    if (!this.jiahaoVoicesEnabled) {
      this.jiahaoVoiceSeq++;
      this.stopJiahaoVoice();
    }
  }

  /** V12.2: Play embedded Heavy-radio Cantonese voice line for Hunter Jiahao (cuts cleanly over SFX, no double-talk) */
  public playJiahaoVoice(key: JiahaoVoiceKey): void {
    if (!this.jiahaoVoicesEnabled) return;
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const seq = ++this.jiahaoVoiceSeq;
    this.stopJiahaoVoice();

    const startDecoded = (buf: AudioBuffer | null) => {
      if (!buf || seq !== this.jiahaoVoiceSeq || this.ctx !== ctx || !this.enabled || !this.jiahaoVoicesEnabled) {
        return;
      }
      this.stopJiahaoVoice();
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.86, ctx.currentTime);
      src.connect(g).connect(out);
      this.activeJiahaoVoice = src;
      this.activeJiahaoVoiceGain = g;
      src.onended = () => {
        if (this.activeJiahaoVoice === src) {
          this.activeJiahaoVoice = null;
          this.activeJiahaoVoiceGain = null;
        }
      };
      try {
        src.start(ctx.currentTime);
      } catch {
        if (this.activeJiahaoVoice === src) {
          this.activeJiahaoVoice = null;
          this.activeJiahaoVoiceGain = null;
        }
      }
    };

    const cached = this.jiahaoVoiceBuffers[key];
    if (cached) {
      startDecoded(cached);
    } else {
      void this.decodeJiahaoVoiceBuffer(ctx, key).then(startDecoded);
    }
  }

  private decodeAwmSfxBuffer(ctx: AudioContext, key: AwmCc0SfxKey): Promise<AudioBuffer | null> {
    const cached = this.awmSfxBuffers[key];
    if (cached) return Promise.resolve(cached);
    if (this.awmSfxFailed[key]) return Promise.resolve(null);
    const pending = this.awmSfxPending[key];
    if (pending) return pending;
    if (typeof atob !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }
    const b64 = AWM_CC0_SFX_BASE64[key];
    if (!b64) return Promise.resolve(null);

    let task: Promise<AudioBuffer | null> | null = null;
    task = new Promise<AudioBuffer | null>((resolve) => {
      try {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const arrayBuf = bytes.buffer.slice(0);
        let settled = false;
        const finish = (buf: AudioBuffer | null) => {
          if (settled) return;
          settled = true;
          if (buf && this.ctx === ctx) {
            this.awmSfxBuffers[key] = buf;
          } else if (!buf && this.ctx === ctx) {
            this.awmSfxFailed[key] = true;
          }
          if (task && this.awmSfxPending[key] === task) {
            delete this.awmSfxPending[key];
          }
          resolve(buf);
        };
        const maybePromise = ctx.decodeAudioData(
          arrayBuf,
          (decoded) => finish(decoded),
          () => finish(null)
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          void maybePromise.then(
            (decoded) => finish(decoded),
            () => finish(null)
          );
        }
      } catch {
        if (this.ctx === ctx) {
          this.awmSfxFailed[key] = true;
        }
        if (task && this.awmSfxPending[key] === task) {
          delete this.awmSfxPending[key];
        }
        resolve(null);
      }
    });
    if (!this.awmSfxBuffers[key] && !this.awmSfxFailed[key]) {
      this.awmSfxPending[key] = task;
    }
    return task;
  }

  /** V12.2.4/V13.2: Authentic CC0 .338 AWM live-fire report (calibrated to unified SFX bus loudness + subtle room tail) */
  public playAwmShoot(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const cached = this.awmSfxBuffers.shot;
    if (cached) {
      const src = ctx.createBufferSource();
      src.buffer = cached;
      src.playbackRate.setValueAtTime(0.978 + Math.random() * 0.044, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.84, now);
      src.connect(g).connect(out);
      this.tapSfxReverb(ctx, g, 0.16, now);
      src.start(now);
      return;
    }

    // Immediate zero-latency procedural fallback while MP3 decodes on first gesture (or headless mock)
    void this.decodeAwmSfxBuffer(ctx, 'shot');
    const jit = 0.98 + Math.random() * 0.04;
    const clipper = this.createSoftClipper(ctx);
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(132 * jit, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.14);
    sg.gain.setValueAtTime(0.36, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
    sub.connect(sg).connect(clipper).connect(out);
    sub.start(now);
    sub.stop(now + 0.21);

    if (this.noiseBuf) {
      const blast = ctx.createBufferSource();
      blast.buffer = this.noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200 * jit, now);
      lp.frequency.exponentialRampToValueAtTime(320, now + 0.28);
      lp.Q.setValueAtTime(0.75, now);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.34, now);
      bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);
      blast.connect(lp).connect(bg).connect(out);
      blast.start(now);
      blast.stop(now + 0.6);
    }
  }

  /** V12.2.4: Real CC0 Tikka T3 loaded-mag steel bolt cycle (synced to boltDuration) with procedural fallback */
  public playAwmBoltRack(boltDuration = 0.94): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const safeDur = Math.max(0.44, Number.isFinite(boltDuration) ? boltDuration : 0.94);
    const scale = clamp(safeDur / 0.94, 0.55, 1.15);

    const cached = this.awmSfxBuffers.bolt;
    if (cached) {
      const tStart = now + 0.16 * scale;
      const src = ctx.createBufferSource();
      src.buffer = cached;
      // Cap playbackRate <= 1.18 so high-tier AWM rapid cycling stays natural cold steel instead of chipmunk-pitched
      const speedFit = clamp(0.94 / safeDur, 0.88, 1.18);
      src.playbackRate.setValueAtTime(speedFit * (0.985 + Math.random() * 0.03), tStart);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.72, tStart);
      src.connect(g).connect(out);
      this.tapSfxReverb(ctx, g, 0.1, tStart);
      src.start(tStart);
      return;
    }

    // Headless / first-frame fallback: crisp machined-steel 4-beat bolt cycle
    void this.decodeAwmSfxBuffer(ctx, 'bolt');
    const steelHit = (offset: number, railHz: number, bodyHz: number, dur: number, amp: number) => {
      const t0 = now + offset * scale;
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'sine';
      body.frequency.setValueAtTime(bodyHz, t0);
      body.frequency.exponentialRampToValueAtTime(Math.max(48, bodyHz * 0.5), t0 + Math.min(0.036, dur));
      bg.gain.setValueAtTime(amp * 0.72, t0);
      bg.gain.exponentialRampToValueAtTime(0.0008, t0 + Math.min(0.04, dur));
      body.connect(bg).connect(out);
      body.start(t0);
      body.stop(t0 + Math.min(0.045, dur + 0.008));

      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(railHz, t0);
        bp.Q.setValueAtTime(2.2, t0);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, t0);
        ng.gain.linearRampToValueAtTime(amp, t0 + 0.0025);
        ng.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
        src.connect(bp).connect(ng).connect(out);
        src.start(t0);
        src.stop(t0 + dur + 0.01);
      }
    };
    steelHit(0.26, 1750, 195, 0.036, 0.14);
    steelHit(0.36, 1380, 138, 0.05, 0.19);
    steelHit(0.62, 1280, 125, 0.042, 0.15);
    steelHit(0.74, 1680, 158, 0.046, 0.18);
  }

  private decodeJetSfxBuffer(ctx: AudioContext, key: JiahaoJetSfxKey): Promise<AudioBuffer | null> {
    const cached = this.jetSfxBuffers[key];
    if (cached) return Promise.resolve(cached);
    if (this.jetSfxFailed[key]) return Promise.resolve(null);
    const pending = this.jetSfxPending[key];
    if (pending) return pending;
    if (typeof atob !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }
    const b64 = JIAHAO_JET_SFX_BASE64[key];
    if (!b64) return Promise.resolve(null);

    let task: Promise<AudioBuffer | null> | null = null;
    task = new Promise<AudioBuffer | null>((resolve) => {
      try {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const arrayBuf = bytes.buffer.slice(0);
        let settled = false;
        const finish = (buf: AudioBuffer | null) => {
          if (settled) return;
          settled = true;
          if (buf && this.ctx === ctx) {
            this.jetSfxBuffers[key] = buf;
          } else if (!buf && this.ctx === ctx) {
            this.jetSfxFailed[key] = true;
          }
          if (task && this.jetSfxPending[key] === task) {
            delete this.jetSfxPending[key];
          }
          resolve(buf);
        };
        const maybePromise = ctx.decodeAudioData(
          arrayBuf,
          (decoded) => finish(decoded),
          () => finish(null)
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          void maybePromise.then(
            (decoded) => finish(decoded),
            () => finish(null)
          );
        }
      } catch {
        if (this.ctx === ctx) {
          this.jetSfxFailed[key] = true;
        }
        if (task && this.jetSfxPending[key] === task) {
          delete this.jetSfxPending[key];
        }
        resolve(null);
      }
    });
    if (!this.jetSfxBuffers[key] && !this.jetSfxFailed[key]) {
      this.jetSfxPending[key] = task;
    }
    return task;
  }

  /** V12.2.6/V13.2: TangoFlux 44.1kHz pure pneumatic jet boost (balanced cleanly alongside Jiahao voice) */
  public playJetBoost(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const cached = this.jetSfxBuffers.boost;
    if (cached) {
      const src = ctx.createBufferSource();
      src.buffer = cached;
      src.playbackRate.setValueAtTime(0.985 + Math.random() * 0.03, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.68, now);
      src.connect(g).connect(out);
      src.start(now);
      return;
    }

    // Sawtooth-free pneumatic duct fallback while MP3 pre-decodes on first gesture (or headless mock)
    void this.decodeJetSfxBuffer(ctx, 'boost');
    const clipper = this.createSoftClipper(ctx);
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    tg.gain.setValueAtTime(0.22, now);
    tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.2);
    thump.connect(tg).connect(clipper).connect(out);
    thump.start(now);
    thump.stop(now + 0.22);

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 0.07);
      bp.frequency.exponentialRampToValueAtTime(340, now + 0.36);
      bp.Q.setValueAtTime(1.1, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.24, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
      src.connect(bp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + 0.4);
    }
  }

  /** V12.2.6: Intentionally silent — #1 pure pneumatic boost (0.68s) covers full dash arc with no extra air-brake */
  public playJetStallBrake(): void {
    return;
  }

  /** V13.5: Jiahao tactile 2-stage C4 throw (0ms grab & magnetic arming -> 85ms synced real CC0 weighted air-whoosh) */
  public playC4Throw(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Stage 1 (t=0): grip grab, subtle arming latch click & gear sleeve brush
    const hasClack = this.playTacticalSample(ctx, out, 'clackerClick', now, 0.0, 0.24, 1.18, 0.06, 5600);
    if (!hasClack) {
      const tick = ctx.createOscillator();
      const tg = ctx.createGain();
      tick.type = 'triangle';
      tick.frequency.setValueAtTime(1950, now);
      tick.frequency.exponentialRampToValueAtTime(980, now + 0.025);
      tg.gain.setValueAtTime(0.06, now);
      tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
      tick.connect(tg).connect(out);
      tick.start(now);
      tick.stop(now + 0.038);
    }

    if (this.noiseBuf) {
      const rustle = ctx.createBufferSource();
      rustle.buffer = this.noiseBuf;
      const rBp = ctx.createBiquadFilter();
      rBp.type = 'bandpass';
      rBp.frequency.setValueAtTime(680, now);
      rBp.frequency.exponentialRampToValueAtTime(1250, now + 0.085);
      rBp.Q.setValueAtTime(1.2, now);
      const rG = ctx.createGain();
      rG.gain.setValueAtTime(0.001, now);
      rG.gain.linearRampToValueAtTime(0.085, now + 0.02);
      rG.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);
      rustle.connect(rBp).connect(rG).connect(out);
      rustle.start(now);
      rustle.stop(now + 0.11);
    }

    // Subtle armed piezo micro-chirp (non-piercing)
    const arm = ctx.createOscillator();
    const armG = ctx.createGain();
    arm.type = 'sine';
    arm.frequency.setValueAtTime(2080, now + 0.015);
    arm.frequency.exponentialRampToValueAtTime(2320, now + 0.045);
    armG.gain.setValueAtTime(0.001, now + 0.015);
    armG.gain.linearRampToValueAtTime(0.042, now + 0.022);
    armG.gain.exponentialRampToValueAtTime(0.0008, now + 0.056);
    arm.connect(armG).connect(out);
    arm.start(now + 0.015);
    arm.stop(now + 0.06);

    // Stage 2 (t=85ms, synced to left-hand sidearm release frame): real CC0 throwWhoosh + warm air-body
    const tRel = now + 0.085;
    const hasWhoosh = this.playTacticalSample(ctx, out, 'throwWhoosh', now, 0.085, 0.72, 0.94, 0.1);
    if (this.noiseBuf) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuf;
      const aBp = ctx.createBiquadFilter();
      aBp.type = 'bandpass';
      aBp.frequency.setValueAtTime(520, tRel);
      aBp.frequency.exponentialRampToValueAtTime(195, tRel + 0.16);
      aBp.Q.setValueAtTime(1.1, tRel);
      const aG = ctx.createGain();
      aG.gain.setValueAtTime(0.001, tRel);
      aG.gain.linearRampToValueAtTime(hasWhoosh ? 0.16 : 0.24, tRel + 0.024);
      aG.gain.exponentialRampToValueAtTime(0.0008, tRel + 0.18);
      air.connect(aBp).connect(aG).connect(out);
      air.start(tRel);
      air.stop(tRel + 0.2);
    }
  }

  /** V13.5: Heavy magnetic C4 surface clamp/slap foley (wall/floor/crate lock OR enemy double-beep confirm) */
  public playC4Stick(stuckToEnemy = false, dist = 6): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const att = clamp(1.0 - Math.max(0, dist - 4) / 42, 0.36, 1.0);

    const hasClamp = this.playTacticalSample(
      ctx,
      out,
      'magClamp',
      now,
      0.0,
      (stuckToEnemy ? 0.9 : 0.84) * att,
      stuckToEnemy ? 1.03 : 0.96,
      0.18 * att
    );
    this.playTacticalSample(ctx, out, 'tailSwitch', now, 0.014, 0.34 * att, 1.24, 0.08 * att);

    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(132, now);
    thud.frequency.exponentialRampToValueAtTime(46, now + 0.068);
    tg.gain.setValueAtTime((hasClamp ? 0.26 : 0.34) * att, now);
    tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
    thud.connect(tg).connect(out);
    thud.start(now);
    thud.stop(now + 0.085);

    if (!hasClamp && this.noiseBuf) {
      const slap = ctx.createBufferSource();
      slap.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.Q.setValueAtTime(1.4, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.18 * att, now);
      sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
      slap.connect(bp).connect(sg).connect(out);
      slap.start(now);
      slap.stop(now + 0.065);
    }

    if (stuckToEnemy) {
      // Unmistakable high-clarity tactical double-chirp confirm when sticking to a target
      [2420, 2960].forEach((hz, idx) => {
        const t = now + 0.028 + idx * 0.068;
        const lp = this.createWarmLowpass(ctx, 4400, 3800, 0.048, t, 0.85);
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(hz, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.105, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.048);
        o.connect(lp).connect(g).connect(out);
        o.start(t);
        o.stop(t + 0.055);
      });
    } else {
      this.playC4Beep(0.12);
    }
  }

  /** V13.5: Crisp M57 tactical remote detonator clacker switch + RF trigger chirp (55ms before blast) */
  public playC4DetonatorClick(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const hasClick = this.playTacticalSample(ctx, out, 'clackerClick', now, 0.0, 0.8, 1.04, 0.06);
    this.playTacticalSample(ctx, out, 'tailSwitch', now, 0.014, 0.3, 1.42, 0.04);
    if (!hasClick) {
      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(2400, now);
      click.frequency.exponentialRampToValueAtTime(780, now + 0.024);
      cg.gain.setValueAtTime(0.16, now);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
      click.connect(cg).connect(out);
      click.start(now);
      click.stop(now + 0.038);
    }

    const rf = ctx.createOscillator();
    const rg = ctx.createGain();
    rf.type = 'sine';
    rf.frequency.setValueAtTime(3050, now + 0.004);
    rf.frequency.exponentialRampToValueAtTime(1880, now + 0.022);
    rg.gain.setValueAtTime(0.042, now + 0.004);
    rg.gain.exponentialRampToValueAtTime(0.0008, now + 0.026);
    rf.connect(rg).connect(out);
    rf.start(now + 0.004);
    rf.stop(now + 0.03);
  }

  /** V12.2/V13.5: Smoothly accelerating filtered tactical C4 LED piezo beep (boolean or 0..1 urgency, non-piercing) */
  public playC4Beep(urgency: boolean | number = false): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const u = typeof urgency === 'number' ? clamp(urgency, 0, 1) : urgency ? 0.88 : 0.12;
    const hz = 2180 + u * 740;
    const dur = 0.068 - u * 0.026;

    const lp = this.createWarmLowpass(ctx, 3850 + u * 850, 3200 + u * 600, dur, now, 0.85);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = this.sfxProfile === 'classic' ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(hz, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(
      this.sfxProfile === 'classic' ? 0.12 + u * 0.06 : 0.085 + u * 0.048,
      now + 0.0035
    );
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(lp).connect(g).connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.01);

    const tone = ctx.createOscillator();
    const tg = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(hz * 0.5, now);
    tg.gain.setValueAtTime(0.052 + u * 0.028, now);
    tg.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    tone.connect(tg).connect(out);
    tone.start(now);
    tone.stop(now + dur + 0.01);
  }

  /** V12.2/V13.5: Heavy concussive C4 detonation blast (real CC0 ordnance punch + debris + sub pressure + room tail) */
  public playC4Detonate(overload = false): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const clipper = this.createSoftClipper(ctx);
    clipper.connect(out);

    const hasRealBlast = this.playTacticalSample(
      ctx,
      clipper,
      'blastPunch',
      now,
      0.0,
      overload ? 0.98 : 0.9,
      overload ? 0.9 : 0.97,
      overload ? 0.44 : 0.34
    );
    if (hasRealBlast) {
      this.playTacticalSample(ctx, clipper, 'blastDebris', now, 0.085, overload ? 0.5 : 0.42, 0.94, 0.26, 0, 420);

      // Chest-punch sub-bass sine drop
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(overload ? 128 : 114, now);
      sub.frequency.exponentialRampToValueAtTime(overload ? 22 : 26, now + (overload ? 0.54 : 0.44));
      sg.gain.setValueAtTime(overload ? 0.46 : 0.38, now);
      sg.gain.exponentialRampToValueAtTime(0.0008, now + (overload ? 0.58 : 0.48));
      sub.connect(sg).connect(clipper);
      sub.start(now);
      sub.stop(now + 0.6);

      // Warm low-mid pressure roar
      const body = ctx.createOscillator();
      const bLp = this.createWarmLowpass(ctx, 360, 85, 0.38, now, 0.85);
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(155, now);
      body.frequency.exponentialRampToValueAtTime(32, now + 0.38);
      bg.gain.setValueAtTime(0.24, now);
      bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
      body.connect(bLp).connect(bg).connect(clipper);
      body.start(now);
      body.stop(now + 0.44);

      if (overload && this.noiseBuf) {
        const cr = ctx.createBufferSource();
        cr.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(2800, now);
        hp.frequency.exponentialRampToValueAtTime(900, now + 0.16);
        hp.Q.setValueAtTime(1.1, now);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.32, now);
        cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
        cr.connect(hp).connect(cg).connect(clipper);
        this.tapSfxReverb(ctx, cg, 0.38, now);
        cr.start(now);
        cr.stop(now + 0.2);
      }
      return;
    }

    // Classic / pre-decode fallback synth blast
    const subLp = this.createWarmLowpass(ctx, 480, 95, 0.44, now, 0.9);
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.44);
    sg.gain.setValueAtTime(0.42, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
    sub.connect(subLp).connect(sg).connect(clipper);
    sub.start(now);
    sub.stop(now + 0.5);

    const boom = ctx.createOscillator();
    const boomG = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(108, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    boomG.gain.setValueAtTime(0.36, now);
    boomG.gain.exponentialRampToValueAtTime(0.0008, now + 0.46);
    boom.connect(boomG).connect(clipper);
    boom.start(now);
    boom.stop(now + 0.48);

    if (this.noiseBuf) {
      const blast = ctx.createBufferSource();
      blast.buffer = this.noiseBuf;
      const lp = this.createWarmLowpass(ctx, 2500, 220, 0.42, now, 0.85);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.4, now);
      bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.44);
      blast.connect(lp).connect(bg).connect(clipper);
      this.tapSfxReverb(ctx, bg, 0.3, now);
      blast.start(now);
      blast.stop(now + 0.46);

      const crack = ctx.createBufferSource();
      crack.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2000, now);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.26, now);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
      crack.connect(hp).connect(cg).connect(out);
      crack.start(now);
      crack.stop(now + 0.09);
    }
  }

  /** V12.2.2: Light, snappy push-up cloth/palm tap & crisp boot-step rhythm for rapid Z <-> Shift Dragon-Step (BV1mKbk6gENe) */
  public playProneCancel(toProne: boolean, streak = 0): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const sBoost = Math.min(5, Math.max(0, streak));
    const pitchJitter = 0.94 + Math.random() * 0.12;
    const gainJitter = 0.88 + Math.random() * 0.24;

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      if (toProne) {
        bp.frequency.setValueAtTime((1150 + sBoost * 40) * pitchJitter, now);
        bp.frequency.exponentialRampToValueAtTime(420 * pitchJitter, now + 0.06);
        bp.Q.setValueAtTime(1.3, now);
      } else {
        bp.frequency.setValueAtTime((1550 + sBoost * 55) * pitchJitter, now);
        bp.frequency.exponentialRampToValueAtTime((2600 + sBoost * 120) * pitchJitter, now + 0.05);
        bp.Q.setValueAtTime(1.6, now);
      }
      const ng = ctx.createGain();
      ng.gain.setValueAtTime((toProne ? 0.125 : 0.115) * gainJitter, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + (toProne ? 0.068 : 0.055));
      src.connect(bp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + 0.075);
    }

    const tap = ctx.createOscillator();
    const tg = ctx.createGain();
    tap.type = 'triangle';
    if (toProne) {
      tap.frequency.setValueAtTime((195 + sBoost * 10) * pitchJitter, now);
      tap.frequency.exponentialRampToValueAtTime(72 * pitchJitter, now + 0.05);
    } else {
      tap.frequency.setValueAtTime((220 + sBoost * 14) * pitchJitter, now);
      tap.frequency.exponentialRampToValueAtTime((390 + sBoost * 28) * pitchJitter, now + 0.045);
    }
    tg.gain.setValueAtTime((toProne ? 0.13 : 0.11) * gainJitter, now);
    tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.058);
    tap.connect(tg).connect(out);
    tap.start(now);
    tap.stop(now + 0.062);
  }

  /** V12.3: Crisp canted rail / tactical stance mechanical click & shoulder shift */
  public playTacticalStanceToggle(entering: boolean): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    if (entering) {
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.032);
    } else {
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.036);
    }
    g.gain.setValueAtTime(0.095, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.044);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.048);

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(entering ? 2400 : 1700, now);
      bp.Q.setValueAtTime(2.0, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.085, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);
      src.connect(bp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + 0.048);
    }
  }

  /** V12.3/V13.5: PEQ Tactical Laser micro-switch tactile click (CC0 mechanical click + diode relay) */
  public playLaserToggle(on: boolean): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.playTacticalSample(ctx, out, 'clackerClick', now, 0.0, 0.34, on ? 1.38 : 1.18, 0.03, 6200);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(on ? 1850 : 1320, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 2420 : 880, now + 0.02);
    g.gain.setValueAtTime(0.044, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.034);
  }

  /** V13.5: Solid rubberized tactical weapon-light tail-cap switch click */
  public playFlashlightToggle(on: boolean): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const hasReal = this.playTacticalSample(ctx, out, 'tailSwitch', now, 0.0, 0.72, on ? 1.05 : 0.88, 0.05);
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = hasReal ? 'sine' : 'triangle';
    body.frequency.setValueAtTime(on ? 290 : 210, now);
    body.frequency.exponentialRampToValueAtTime(on ? 165 : 115, now + 0.022);
    bg.gain.setValueAtTime(hasReal ? 0.075 : 0.13, now);
    bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
    body.connect(bg).connect(out);
    body.start(now);
    body.stop(now + 0.035);
  }

  /** V13.5: Crisp subtle radial detent tick when hovering sectors in the [Y] tactical device wheel */
  public playTacticalWheelTick(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const hasReal = this.playTacticalSample(ctx, out, 'tailSwitch', now, 0.0, 0.22, 1.56, 0.0, 4800);
    if (!hasReal) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1650, now);
      o.frequency.exponentialRampToValueAtTime(1180, now + 0.014);
      g.gain.setValueAtTime(0.035, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);
      o.connect(g).connect(out);
      o.start(now);
      o.stop(now + 0.022);
    }
  }

  /** V13: Heavy kinetic boot kick whoosh & impact punch */
  public playKick(hit: boolean): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = hit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(hit ? 210 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(hit ? 46 : 58, now + (hit ? 0.16 : 0.11));
    g.gain.setValueAtTime(hit ? 0.24 : 0.13, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + (hit ? 0.18 : 0.12));
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.19);

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(hit ? 920 : 620, now);
      bp.Q.setValueAtTime(1.4, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(hit ? 0.19 : 0.1, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
      src.connect(bp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + 0.13);
    }
  }

  /** V13: Elastic pogo head-stomp rebound chime */
  public playPogoBounce(streak = 1): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const boost = Math.min(8, Math.max(0, streak - 1)) * 55;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240 + boost, now);
    osc.frequency.exponentialRampToValueAtTime(680 + boost * 1.4, now + 0.11);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** V13: Action Trigger Chip crystalline activation ping (softened non-fatiguing mix) */
  public playChipTrigger(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const freqs = [740, 1110];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.025);
      osc.frequency.exponentialRampToValueAtTime(f * 1.24, now + idx * 0.025 + 0.07);
      g.gain.setValueAtTime(0.068, now + idx * 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.025 + 0.085);
      osc.connect(g).connect(out);
      osc.start(now + idx * 0.025);
      osc.stop(now + idx * 0.025 + 0.09);
    });
  }

  /** V13: Modular Tesseract armor cube shatter crunch (filtered heavy break + glass/metal scatter) */
  public playTesseractPartBreak(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const lp = this.createWarmLowpass(ctx, 1650, 220, 0.24, now, 1.1);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(84, now + 0.22);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
    osc.connect(lp).connect(g).connect(out);
    this.tapSfxReverb(ctx, g, 0.22, now);
    osc.start(now);
    osc.stop(now + 0.26);

    if (this.noiseBuf) {
      const crunch = ctx.createBufferSource();
      crunch.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1950, now);
      bp.frequency.exponentialRampToValueAtTime(620, now + 0.16);
      bp.Q.setValueAtTime(1.5, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      crunch.connect(bp).connect(ng).connect(out);
      crunch.start(now);
      crunch.stop(now + 0.2);
    }
  }

  /** V13: Rising lava sizzle + updraft blast */
  public playLavaSizzle(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1400, now);
      hp.Q.setValueAtTime(0.9, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      src.connect(hp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + 0.25);
    }
  }

  /** V13: Magnetic XP gem pickup sparkle */
  public playXpPickup(isGold = false): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isGold ? 980 : 720, now);
    osc.frequency.exponentialRampToValueAtTime(isGold ? 1680 : 1140, now + 0.06);
    g.gain.setValueAtTime(isGold ? 0.1 : 0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  /** V13.1: Hunter Jiahao thumbs-down snappy leather wrist-flip & low comic drop */
  public playJiahaoThumbsDown(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Crisp wrist-turn downward comic drop tone
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.13);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.16);

    // Subtle glove leather snap / air flick
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450, now);
      bp.frequency.exponentialRampToValueAtTime(520, now + 0.085);
      bp.Q.setValueAtTime(1.6, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.11, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);
      src.connect(bp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + 0.1);
    }
  }

  /** V13.1: PET iced tea bottle cap twist-crack & chilled air hiss */
  public playIcedTeaOpen(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Two-stage plastic tamper-ring crack clicks
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.032;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1780 + i * 320, t);
      osc.frequency.exponentialRampToValueAtTime(720, t + 0.022);
      g.gain.setValueAtTime(0.095, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.028);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.03);
    }

    // Crisp chilled PET opening hiss
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3400, now + 0.045);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.setValueAtTime(0.085, now + 0.048);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
      src.connect(hp).connect(ng).connect(out);
      src.start(now + 0.045);
      src.stop(now + 0.17);
    }
  }

  /** V13.1: Rhythmic iced black tea gulp foley (step 0..2) */
  public playIcedTeaGulp(step: 0 | 1 | 2): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const base = 175 + step * 18;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.15, now + 0.055);
    osc.frequency.exponentialRampToValueAtTime(base * 1.15, now + 0.115);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.13, now + 0.028);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.125);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** V13.1: Crisp basketball gooseneck wrist-flick bottle release whoosh */
  public playBottleShotRelease(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, now);
      bp.frequency.exponentialRampToValueAtTime(1950, now + 0.11);
      bp.Q.setValueAtTime(1.5, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
      src.connect(bp).connect(ng).connect(out);
      src.start(now);
      src.stop(now + 0.14);
    }

    // Light fingertip flick pop off the PET bottle rim
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.055);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** V13.1: Hollow PET plastic bottle clack-bounce foley with distance & speed attenuation */
  public playBottleBounce(intensity = 1, dist = 4): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const atten = Math.max(0.08, Math.min(1, intensity)) * Math.max(0.12, 1 / (1 + Math.max(0, dist) * 0.14));
    const jitter = 0.94 + Math.random() * 0.12;

    // Dual hollow PET cylinder cavity resonances
    const modes: readonly [number, number, number][] = [
      [490 * jitter, 0.075, 0.13 * atten],
      [1210 * jitter, 0.042, 0.075 * atten],
    ];
    for (const [freq, dur, vol] of modes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + dur);
      g.gain.setValueAtTime(Math.max(0.001, vol), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.01);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    }
  }

  /** V13.5: Full-duration 1.2s tactical strobe (Approved Profile A: CC0 pressure-pad + xenon ignition + sustained 14Hz pulse wall + 14Hz AM driver hum + capacitor discharge tail + closing tail-cap click) */
  public playJiahaoStrobePulse(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const clipper = this.createSoftClipper(ctx);
    clipper.connect(out);

    // 1. Hard CC0 tail-cap pressure-pad press + weighty high-voltage ignition pop
    const hasSwitch = this.playTacticalSample(ctx, clipper, 'strobeSwitch', now, 0.0, 0.78, 1.05, 0.1);
    if (!hasSwitch) {
      const sw = ctx.createOscillator();
      const swG = ctx.createGain();
      sw.type = 'triangle';
      sw.frequency.setValueAtTime(2150, now);
      sw.frequency.exponentialRampToValueAtTime(640, now + 0.022);
      swG.gain.setValueAtTime(0.15, now);
      swG.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
      sw.connect(swG).connect(clipper);
      sw.start(now);
      sw.stop(now + 0.034);
    }

    const ignThump = ctx.createOscillator();
    const ignG = ctx.createGain();
    ignThump.type = 'sine';
    ignThump.frequency.setValueAtTime(240, now + 0.004);
    ignThump.frequency.exponentialRampToValueAtTime(52, now + 0.085);
    ignG.gain.setValueAtTime(0.3, now + 0.004);
    ignG.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
    ignThump.connect(ignG).connect(clipper);
    ignThump.start(now + 0.004);
    ignThump.stop(now + 0.11);

    if (this.noiseBuf) {
      const ignArc = ctx.createBufferSource();
      ignArc.buffer = this.noiseBuf;
      const ignBp = ctx.createBiquadFilter();
      ignBp.type = 'bandpass';
      ignBp.frequency.setValueAtTime(2900, now + 0.004);
      ignBp.frequency.exponentialRampToValueAtTime(1450, now + 0.095);
      ignBp.Q.setValueAtTime(1.15, now + 0.004);
      const ignArcG = ctx.createGain();
      ignArcG.gain.setValueAtTime(0.36, now + 0.004);
      ignArcG.gain.exponentialRampToValueAtTime(0.0008, now + 0.105);
      ignArc.connect(ignBp).connect(ignArcG).connect(clipper);
      this.tapSfxReverb(ctx, ignArcG, 0.28, now + 0.004);
      ignArc.start(now + 0.004);
      ignArc.stop(now + 0.12);
    }

    // 2. Full 1.15s 14Hz strobe pulse wall (15 flashes, steady authority through 0.78s, smooth power-down taper)
    const pulseCount = 15;
    for (let i = 0; i < pulseCount; i++) {
      const t = now + 0.052 + i * 0.0715;
      const env =
        i < 10 ? 1.0 - i * 0.018 : Math.max(0.18, 0.82 * (1 - (i - 9) / (pulseCount - 8.5)));

      if (this.noiseBuf) {
        const pNoise = ctx.createBufferSource();
        pNoise.buffer = this.noiseBuf;
        const pBp = ctx.createBiquadFilter();
        pBp.type = 'bandpass';
        pBp.frequency.setValueAtTime(2550 + (i % 2) * 520, t);
        pBp.Q.setValueAtTime(2.0, t);
        const pG = ctx.createGain();
        pG.gain.setValueAtTime(0.001, t);
        pG.gain.linearRampToValueAtTime(0.19 * env, t + 0.0025);
        pG.gain.exponentialRampToValueAtTime(0.0008, t + 0.036);
        pNoise.connect(pBp).connect(pG).connect(clipper);
        this.tapSfxReverb(ctx, pG, 0.18 * env, t);
        pNoise.start(t);
        pNoise.stop(t + 0.044);
      }

      // Low-mid electromagnetic coil / xenon throb per flash
      const throb = ctx.createOscillator();
      const throbLp = ctx.createBiquadFilter();
      const throbG = ctx.createGain();
      throb.type = 'triangle';
      throb.frequency.setValueAtTime(182 + (i % 2) * 18, t);
      throb.frequency.exponentialRampToValueAtTime(72, t + 0.034);
      throbLp.type = 'lowpass';
      throbLp.frequency.setValueAtTime(620, t);
      throbG.gain.setValueAtTime(0.001, t);
      throbG.gain.linearRampToValueAtTime(0.135 * env, t + 0.003);
      throbG.gain.exponentialRampToValueAtTime(0.0008, t + 0.038);
      throb.connect(throbLp).connect(throbG).connect(clipper);
      throb.start(t);
      throb.stop(t + 0.045);
    }

    // 3. Sustained 14Hz AM-modulated warm xenon driver hum across the 1.2s burst
    const dur = 1.18;
    const hum = ctx.createOscillator();
    const hum2 = ctx.createOscillator();
    const hum2SubG = ctx.createGain();
    const humLp = this.createWarmLowpass(ctx, 1550, 340, dur - 0.02, now + 0.02, 0.85);
    const humGain = ctx.createGain();
    const modGain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();

    hum.type = 'triangle';
    hum.frequency.setValueAtTime(96, now + 0.02);
    hum.frequency.linearRampToValueAtTime(104, now + 0.82);
    hum.frequency.exponentialRampToValueAtTime(52, now + dur);

    hum2.type = 'sine';
    hum2.frequency.setValueAtTime(1420, now + 0.02);
    hum2.frequency.linearRampToValueAtTime(1620, now + 0.78);
    hum2.frequency.exponentialRampToValueAtTime(640, now + dur);
    hum2SubG.gain.setValueAtTime(0.11, now + 0.02);

    humGain.gain.setValueAtTime(0.001, now + 0.015);
    humGain.gain.linearRampToValueAtTime(0.115, now + 0.075);
    humGain.gain.setValueAtTime(0.108, now + 0.78);
    humGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    modGain.gain.setValueAtTime(0.62, now);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(14, now);
    lfoDepth.gain.setValueAtTime(0.38, now);
    lfo.connect(lfoDepth).connect(modGain.gain);

    hum.connect(humLp);
    hum2.connect(hum2SubG).connect(humLp);
    humLp.connect(modGain).connect(humGain).connect(clipper);
    this.tapSfxReverb(ctx, humGain, 0.18, now + 0.02);

    hum.start(now + 0.015);
    hum.stop(now + dur + 0.02);
    hum2.start(now + 0.015);
    hum2.stop(now + dur + 0.02);
    lfo.start(now + 0.015);
    lfo.stop(now + dur + 0.02);

    // 4. Capacitor cool-down discharge sigh (0.94s -> 1.24s) + crisp closing tail-cap latch release
    if (this.noiseBuf) {
      const sigh = ctx.createBufferSource();
      sigh.buffer = this.noiseBuf;
      const sBp = ctx.createBiquadFilter();
      sBp.type = 'bandpass';
      sBp.frequency.setValueAtTime(1900, now + 0.94);
      sBp.frequency.exponentialRampToValueAtTime(420, now + 1.22);
      sBp.Q.setValueAtTime(1.6, now + 0.94);
      const sG = ctx.createGain();
      sG.gain.setValueAtTime(0.001, now + 0.94);
      sG.gain.linearRampToValueAtTime(0.095, now + 0.99);
      sG.gain.exponentialRampToValueAtTime(0.0008, now + 1.24);
      sigh.connect(sBp).connect(sG).connect(clipper);
      this.tapSfxReverb(ctx, sG, 0.22, now + 0.94);
      sigh.start(now + 0.94);
      sigh.stop(now + 1.26);
    }

    this.playTacticalSample(ctx, clipper, 'tailSwitch', now, 1.1, 0.44, 0.86, 0.08, 4200);
  }

  /** V13.4: Crisp cool-cyan tactical strobe kill-reset ready chime */
  public playJiahaoStrobeReady(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const freqs = [1180, 1760];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.038;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.065);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.085);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }
}
