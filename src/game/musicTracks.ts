import type { MusicTrackId, MusicTrackMeta } from './types';
import { ALBUM_TRACK_METAS, ALBUM_TRACK_SCORES } from './musicAlbumTracks';

export type KickStyle =
  | 'soft-pulse'
  | 'synthwave'
  | 'industrial-stomp'
  | 'liquid-break'
  | 'dnb-punch'
  | 'acid-techno'
  | 'trance-punch'
  | 'war-double'
  | 'lofi-warm'
  | 'cinema-taiko'
  | 'dreamwave-punch';

export type SnareStyle =
  | 'brush-rim'
  | 'gated-80s'
  | 'industrial-clang'
  | 'airy-rim'
  | 'dnb-snap'
  | 'foundry-anvil'
  | 'hyper-clap'
  | 'war-snare'
  | 'lofi-rim'
  | 'cinema-tom'
  | 'dreamwave-gate'
  | 'guzheng-rim';

export type HatStyle =
  | 'shaker'
  | 'crisp-16th'
  | 'metallic-clang'
  | 'glass-shaker'
  | 'rail-clack'
  | 'industrial-hat'
  | 'rapid-trance'
  | 'cymbal-ride'
  | 'vinyl-brush'
  | 'silk-shaker'
  | 'cyber-tick';

export type BassStyle =
  | 'warm-sub'
  | 'synthwave-oct'
  | 'industrial-grit'
  | 'liquid-sub'
  | 'western-twang'
  | 'acid-303'
  | 'trance-offbeat'
  | 'boss-ostinato'
  | 'jazz-upright'
  | 'cinema-cello'
  | 'dreamwave-oct'
  | 'eastern-sub'
  | 'orchestral-sub';

export type PadStyle =
  | 'lush-warm'
  | 'analog-tri'
  | 'dark-drone'
  | 'aurora-choir'
  | 'western-tremolo'
  | 'reactor-pad'
  | 'trance-supersaw'
  | 'boss-brass'
  | 'rhodes-warm'
  | 'cinema-strings'
  | 'dreamwave-juno'
  | 'ink-pad'
  | 'epic-orchestra';

export type ArpStyle =
  | 'harp-bell'
  | 'synth-pluck'
  | 'metallic-seq'
  | 'fm-bell'
  | 'western-pluck'
  | 'acid-blip'
  | 'arcade-arp'
  | 'war-ostinato'
  | 'rhodes-keys'
  | 'felt-piano'
  | 'dreamwave-arp'
  | 'guzheng-pluck'
  | 'staccato-strings';

export type LeadStyle =
  | 'warm-flute'
  | 'retro-hero'
  | 'phrygian-saw'
  | 'sky-bell-lead'
  | 'outlaw-guitar'
  | 'reactor-lead'
  | 'chip-hyper'
  | 'boss-choir-brass'
  | 'noir-flute'
  | 'felt-melody'
  | 'dreamwave-lead'
  | 'dizi-flute'
  | 'epic-horn';

export type CounterStyle =
  | 'soft-strings'
  | 'bell-chime'
  | 'guzheng-harm'
  | 'cello-counter'
  | 'synth-counter';

export type DrumVariant = 'off' | 'minimal' | 'half' | 'groove' | 'full' | 'build';

export type AmbienceKind = 'rain-vinyl' | 'starlight-air' | 'bamboo-wind';

export type MelodyNoteTuple = readonly [number, number] | readonly [number, number, number];

export interface TrackSectionDef {
  readonly id: string;
  readonly label: string;
  readonly barRoots: readonly [number, number, number, number, number, number, number, number];
  readonly barChords: readonly [
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
  ];
  readonly barArps: readonly [
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
  ];
  readonly leadNotes?: Readonly<Record<number, MelodyNoteTuple>>;
  readonly counterNotes?: Readonly<Record<number, MelodyNoteTuple>>;
  readonly arpPattern?: readonly number[];
  readonly bassSteps?: readonly (BassStep | null)[];
  readonly drumVariant: DrumVariant;
  readonly kickScale: number;
  readonly snareScale: number;
  readonly hatScale: number;
  readonly bassScale: number;
  readonly padScale: number;
  readonly arpScale: number;
  readonly leadScale: number;
  readonly counterScale: number;
  readonly filterOpen?: number;
  readonly crashOnStart?: boolean;
  readonly riserOnEnd?: boolean;
  readonly taikoAccent?: boolean;
  readonly delaySend?: number;
}

export interface TrackArrangement {
  readonly sections: Readonly<Record<string, TrackSectionDef>>;
  readonly sequence: readonly string[];
  readonly counterStyle: CounterStyle;
  readonly counterBaseGain: number;
  readonly delaySteps?: number;
  readonly delayFeedback?: number;
  readonly ambienceKind?: AmbienceKind;
  readonly ambienceGain?: number;
}

export interface BassStep {
  readonly semi: number;
  readonly accent?: boolean;
  readonly slideToSemi?: number;
  readonly durSteps?: number;
  readonly vel?: number;
}

export interface KickPreset {
  readonly style: KickStyle;
  /** Base 16-step velocity pattern (0 = rest, >0 = velocity scale) */
  readonly steps: readonly number[];
  /** Additional/boosted steps enabled at intensity >= 1 */
  readonly layer1Steps?: readonly number[];
  /** Additional/boosted steps enabled at intensity >= 2 || heavyMode */
  readonly layer2Steps?: readonly number[];
  /** Bars (0..7) where turnaroundSteps are blended */
  readonly turnaroundBars?: readonly number[];
  readonly turnaroundSteps?: readonly number[];
  readonly startHz: number;
  readonly endHz: number;
  /** Pitch sweep duration in units of stepSec */
  readonly pitchDurMult: number;
  /** Amplitude decay duration in units of stepSec */
  readonly ampDurMult: number;
  readonly baseGain: number;
  readonly clickHz: number;
  readonly clickGain: number;
  readonly drive?: boolean;
}

export interface SnarePreset {
  readonly style: SnareStyle;
  readonly steps: readonly number[];
  /** Ghost snare / secondary hits enabled at intensity >= 1 */
  readonly layer1Steps?: readonly number[];
  /** Energized rolls / heavy hits enabled at intensity >= 2 || heavyMode */
  readonly layer2Steps?: readonly number[];
  readonly fillBars?: readonly number[];
  readonly fillSteps?: readonly number[];
  readonly bodyStartHz: number;
  readonly bodyEndHz: number;
  readonly noiseFreqHz: number;
  readonly noiseQ: number;
  readonly baseGain: number;
  readonly durMult: number;
}

export interface HatPreset {
  readonly style: HatStyle;
  /** 16-step velocity pattern: 0 = rest, <0.65 = closed/ghost, >=0.65 = open/accent */
  readonly steps: readonly number[];
  /** Extra hi-hat motion enabled at intensity >= 1 */
  readonly layer1Steps?: readonly number[];
  /** Extra energized hats enabled at intensity >= 2 || heavyMode */
  readonly layer2Steps?: readonly number[];
  readonly openFreqHz: number;
  readonly closedFreqHz: number;
  readonly baseGain: number;
  /** Subtle crash shimmer on section downbeats (bar 0 & 4) at intensity >= 2 */
  readonly crashOnSection?: boolean;
}

export interface BassPreset {
  readonly style: BassStyle;
  /** 16-step riff pattern (null = rest) */
  readonly steps: readonly (BassStep | null)[];
  readonly baseGain: number;
  readonly filterStartHz: number;
  readonly filterEndHz: number;
  readonly filterQ: number;
  readonly accentFilterHz: number;
  readonly sidechainBeats: boolean;
  readonly subGain: number;
  readonly drive?: boolean;
}

export interface PadPreset {
  readonly style: PadStyle;
  /** 16th-note indices where chord voices trigger */
  readonly triggerSteps: readonly number[];
  /** Optional energized chord trigger steps in B-section or intensity >= 2 */
  readonly intenseTriggerSteps?: readonly number[];
  readonly durSteps: number;
  readonly attackSteps: number;
  readonly baseGain: number;
  readonly filterStartHz: number;
  readonly filterEndHz: number;
  readonly detuneCents: number;
}

export interface ArpPreset {
  readonly style: ArpStyle;
  /** 16-step index into barArps[bar] (-1 = rest) */
  readonly pattern: readonly number[];
  readonly baseGain: number;
  readonly durMult: number;
  readonly filterStartHz: number;
  readonly filterEndHz: number;
  readonly filterQ: number;
  /** Echo mix disabled (0) in favor of lush procedural stereo plate reverb */
  readonly echoMix: number;
  readonly echoOnEvenBeats?: boolean;
}

export interface LeadPreset {
  readonly style: LeadStyle;
  /** 8-bar (128-step) melodic hook: step128 -> [midi, durationSteps, velocityScale?] */
  readonly notes: Readonly<Record<number, MelodyNoteTuple>>;
  readonly baseGain: number;
  readonly filterStartHz: number;
  readonly filterEndHz: number;
  readonly detuneCents: number;
  readonly echoMix?: number;
}

export interface MusicTrackScore {
  readonly meta: MusicTrackMeta;
  readonly barRoots: readonly [number, number, number, number, number, number, number, number];
  readonly barChords: readonly [
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
  ];
  readonly barArps: readonly [
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
  ];
  readonly kick: KickPreset;
  readonly snare: SnarePreset;
  readonly hat: HatPreset;
  readonly bass: BassPreset;
  readonly pad: PadPreset;
  readonly arp: ArpPreset;
  readonly lead: LeadPreset;
  /** Optional multi-section full-length (56..80 bar) arrangement for V14 album tracks */
  readonly arrangement?: TrackArrangement;
}

/** Convert MIDI note number (A4 = 69 -> 440 Hz) to frequency in Hz */
export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const LOBBY_HORIZON_META: MusicTrackMeta = {
  id: 'lobby-horizon',
  name: '凯洛斯黎明',
  subtitle: '暖色模拟合成器氛围',
  bpm: 96,
  keyLabel: 'A Minor',
  rootMidi: 57,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#7bdff2',
};

const PLAZA_SYNTHWAVE_META: MusicTrackMeta = {
  id: 'plaza-synthwave',
  name: '霓虹广场',
  subtitle: '赛博合成波',
  bpm: 120,
  keyLabel: 'D Minor',
  rootMidi: 62,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#ff6b9d',
};

const CITADEL_INDUSTRIAL_META: MusicTrackMeta = {
  id: 'citadel-industrial',
  name: '堡垒重工',
  subtitle: '暗黑赛博合成摇滚',
  bpm: 126,
  keyLabel: 'E Minor',
  rootMidi: 64,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#ff5733',
};

const SKY_AURORA_META: MusicTrackMeta = {
  id: 'sky-aurora',
  name: '浮空极光',
  subtitle: '空灵极光电子',
  bpm: 112,
  keyLabel: 'F# Minor',
  rootMidi: 66,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#5ef2d6',
};

const TRAIN_DESPERADO_META: MusicTrackMeta = {
  id: 'train-desperado',
  name: '疾驰列车',
  subtitle: '西部鼓打贝斯',
  bpm: 138,
  keyLabel: 'G Minor',
  rootMidi: 67,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#f5a623',
};

const FOUNDRY_OVERDRIVE_META: MusicTrackMeta = {
  id: 'foundry-overdrive',
  name: '熔炉超载',
  subtitle: '暗黑赛博律动',
  bpm: 134,
  keyLabel: 'C Minor',
  rootMidi: 60,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#ff3b30',
};

const SPEEDRUN_HYPER_META: MusicTrackMeta = {
  id: 'speedrun-hyper',
  name: '极限跑酷',
  subtitle: '竞速未来电音',
  bpm: 144,
  keyLabel: 'B Minor',
  rootMidi: 59,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#38bdf8',
};

const BOSS_OVERLORD_META: MusicTrackMeta = {
  id: 'boss-overlord',
  name: '统御者降临',
  subtitle: '史诗电影战歌',
  bpm: 132,
  keyLabel: 'F Minor',
  rootMidi: 65,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#c084fc',
};

export const MUSIC_TRACK_LIST: readonly MusicTrackMeta[] = [
  ...ALBUM_TRACK_METAS,
  LOBBY_HORIZON_META,
  PLAZA_SYNTHWAVE_META,
  CITADEL_INDUSTRIAL_META,
  SKY_AURORA_META,
  TRAIN_DESPERADO_META,
  FOUNDRY_OVERDRIVE_META,
  SPEEDRUN_HYPER_META,
  BOSS_OVERLORD_META,
];

export const MUSIC_TRACK_MAP: Record<MusicTrackId, MusicTrackMeta> = {
  'lobby-horizon': LOBBY_HORIZON_META,
  'plaza-synthwave': PLAZA_SYNTHWAVE_META,
  'citadel-industrial': CITADEL_INDUSTRIAL_META,
  'sky-aurora': SKY_AURORA_META,
  'train-desperado': TRAIN_DESPERADO_META,
  'foundry-overdrive': FOUNDRY_OVERDRIVE_META,
  'speedrun-hyper': SPEEDRUN_HYPER_META,
  'boss-overlord': BOSS_OVERLORD_META,
  'delve-noir': ALBUM_TRACK_SCORES['delve-noir'].meta,
  'tower-ascension': ALBUM_TRACK_SCORES['tower-ascension'].meta,
  'orbital-drift': ALBUM_TRACK_SCORES['orbital-drift'].meta,
  'jade-blade': ALBUM_TRACK_SCORES['jade-blade'].meta,
  'kairos-finale': ALBUM_TRACK_SCORES['kairos-finale'].meta,
};

export function getMusicTrackMeta(id: MusicTrackId): MusicTrackMeta {
  return MUSIC_TRACK_MAP[id] ?? PLAZA_SYNTHWAVE_META;
}

const b = (
  semi: number,
  opts?: { accent?: boolean; slideToSemi?: number; durSteps?: number; vel?: number }
): BassStep => ({
  semi,
  ...(opts ?? {}),
});

/**
 * Full 8-bar (128 sixteenth-note steps) consonant, groove-locked musical scores
 * & studio-voiced presets for all 8 dynamic Kairos FPS tracks.
 */
export const MUSIC_TRACK_SCORES: Record<MusicTrackId, MusicTrackScore> = {
  /**
   * 1. LOBBY HORIZON — 96 BPM A Minor warm chill lo-fi Rhodes & analog synth
   * Progression: Am7 -> Fadd9 -> Dm7 -> Em7 | Am7 -> Fadd9 -> Dm7 -> Em7
   */
  'lobby-horizon': {
    meta: LOBBY_HORIZON_META,
    barRoots: [45, 41, 38, 40, 45, 41, 38, 40],
    barChords: [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 67], // Fadd9 (zero semitone rub)
      [50, 53, 57, 60], // Dm7
      [52, 55, 59, 62], // Em7
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 67], // Fadd9
      [50, 53, 57, 60], // Dm7
      [52, 55, 59, 62], // Em7
    ],
    barArps: [
      [69, 72, 76, 79], // A4 C5 E5 G5
      [65, 69, 72, 79], // F4 A4 C5 G5
      [62, 65, 69, 72], // D4 F4 A4 C5
      [64, 67, 71, 74], // E4 G4 B4 D5
      [69, 72, 76, 81], // A4 C5 E5 A5
      [65, 69, 72, 79], // F4 A4 C5 G5
      [62, 65, 69, 74], // D4 F4 A4 D5
      [64, 67, 71, 76], // E4 G4 B4 E5
    ],
    kick: {
      style: 'soft-pulse',
      steps: [0.82, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.62, 0, 0, 0, 0, 0],
      layer1Steps: [0.86, 0, 0, 0, 0, 0, 0, 0, 0.56, 0, 0.64, 0, 0, 0, 0, 0],
      layer2Steps: [0.9, 0, 0, 0, 0, 0, 0.48, 0, 0.62, 0, 0.68, 0, 0, 0, 0, 0],
      turnaroundBars: [3, 7],
      turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.48, 0],
      startHz: 108,
      endHz: 42,
      pitchDurMult: 0.42,
      ampDurMult: 1.18,
      baseGain: 0.145,
      clickHz: 260,
      clickGain: 0.022,
    },
    snare: {
      style: 'brush-rim',
      steps: [0, 0, 0, 0, 0.64, 0, 0, 0, 0, 0, 0, 0, 0.68, 0, 0, 0],
      layer1Steps: [0, 0, 0, 0, 0.68, 0, 0, 0, 0, 0, 0, 0, 0.72, 0, 0, 0.28],
      fillBars: [7],
      fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.36, 0.42],
      bodyStartHz: 210,
      bodyEndHz: 128,
      noiseFreqHz: 1850,
      noiseQ: 1.35,
      baseGain: 0.056,
      durMult: 0.72,
    },
    hat: {
      style: 'shaker',
      steps: [0, 0, 0.52, 0, 0, 0, 0.52, 0, 0, 0, 0.56, 0, 0, 0, 0.52, 0],
      layer1Steps: [0.28, 0, 0.62, 0, 0.28, 0, 0.62, 0, 0.28, 0, 0.68, 0, 0.28, 0, 0.62, 0.24],
      openFreqHz: 7800,
      closedFreqHz: 9400,
      baseGain: 0.026,
    },
    bass: {
      style: 'warm-sub',
      steps: [
        b(0, { durSteps: 5.5, vel: 0.92 }),
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        b(0, { durSteps: 3.4, vel: 0.82 }),
        null,
        null,
        null,
        b(7, { durSteps: 1.8, vel: 0.66 }),
        null,
      ],
      baseGain: 0.088,
      filterStartHz: 460,
      filterEndHz: 200,
      filterQ: 1.0,
      accentFilterHz: 580,
      sidechainBeats: true,
      subGain: 0.074,
    },
    pad: {
      style: 'lush-warm',
      triggerSteps: [0],
      durSteps: 15.0,
      attackSteps: 2.4,
      baseGain: 0.048,
      filterStartHz: 1080,
      filterEndHz: 520,
      detuneCents: 7,
    },
    arp: {
      style: 'harp-bell',
      pattern: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, -1, 2, -1, 1, -1, -1],
      baseGain: 0.028,
      durMult: 1.8,
      filterStartHz: 1750,
      filterEndHz: 560,
      filterQ: 1.0,
      echoMix: 0,
      echoOnEvenBeats: false,
    },
    lead: {
      style: 'warm-flute',
      notes: {
        0: [76, 6],
        8: [72, 4],
        12: [69, 4],
        16: [72, 6],
        24: [76, 4],
        32: [74, 6],
        40: [72, 4],
        48: [71, 6],
        56: [69, 4],
        64: [81, 6],
        72: [79, 4],
        76: [76, 4],
        80: [79, 6],
        88: [76, 4],
        96: [74, 6],
        104: [72, 4],
        112: [71, 6],
        120: [74, 4],
      },
      baseGain: 0.038,
      filterStartHz: 1650,
      filterEndHz: 820,
      detuneCents: 4,
      echoMix: 0,
    },
  },

  /**
   * 2. PLAZA SYNTHWAVE — 120 BPM D Minor lush 80s cyber-synthwave
   * Progression: Dm -> Bb -> C -> Am | Dm -> F -> C -> A
   */
  'plaza-synthwave': {
    meta: PLAZA_SYNTHWAVE_META,
    barRoots: [38, 34, 36, 33, 38, 41, 36, 33],
    barChords: [
      [50, 53, 57], // Dm
      [46, 50, 53], // Bb
      [48, 52, 55], // C
      [45, 48, 52], // Am
      [50, 53, 57], // Dm
      [53, 57, 60], // F
      [48, 52, 55], // C
      [45, 49, 52], // A (clean major triad leading tone -> Dm!)
    ],
    barArps: [
      [62, 65, 69, 72], // Dm7
      [58, 62, 65, 70], // Bb
      [60, 64, 67, 72], // C
      [57, 60, 64, 67], // Am7
      [62, 65, 69, 74], // Dm
      [65, 69, 72, 77], // F
      [60, 64, 67, 72], // C
      [57, 61, 64, 69], // A
    ],
    kick: {
      style: 'synthwave',
      steps: [1.08, 0, 0, 0, 0.96, 0, 0, 0, 1.0, 0, 0, 0, 0.96, 0, 0, 0],
      turnaroundBars: [3, 7],
      turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.68, 0],
      startHz: 134,
      endHz: 44,
      pitchDurMult: 0.48,
      ampDurMult: 0.94,
      baseGain: 0.19,
      clickHz: 340,
      clickGain: 0.044,
    },
    snare: {
      style: 'gated-80s',
      steps: [0, 0, 0, 0, 0.98, 0, 0, 0, 0, 0, 0, 0, 0.98, 0, 0, 0],
      fillBars: [7],
      fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.56, 0.66],
      bodyStartHz: 192,
      bodyEndHz: 112,
      noiseFreqHz: 1620,
      noiseQ: 1.05,
      baseGain: 0.108,
      durMult: 1.02,
    },
    hat: {
      style: 'crisp-16th',
      steps: [0, 0.3, 0.8, 0.3, 0, 0.3, 0.8, 0.3, 0, 0.3, 0.8, 0.3, 0, 0.3, 0.8, 0.32],
      layer2Steps: [0, 0.36, 0.88, 0.36, 0, 0.36, 0.88, 0.36, 0, 0.36, 0.88, 0.36, 0, 0.36, 0.88, 0.4],
      openFreqHz: 8200,
      closedFreqHz: 10000,
      baseGain: 0.036,
      crashOnSection: true,
    },
    bass: {
      style: 'synthwave-oct',
      steps: [
        b(0, { durSteps: 1.6, vel: 0.85 }),
        null,
        b(12, { accent: true, durSteps: 1.4 }),
        null,
        b(0, { durSteps: 1.6, vel: 0.85 }),
        null,
        b(12, { accent: true, durSteps: 1.4 }),
        null,
        b(0, { durSteps: 1.6, vel: 0.85 }),
        null,
        b(12, { accent: true, durSteps: 1.4 }),
        null,
        b(0, { durSteps: 1.4, vel: 0.85 }),
        null,
        b(12, { accent: true, durSteps: 0.9 }),
        b(7, { durSteps: 0.9, vel: 0.85 }),
      ],
      baseGain: 0.1,
      filterStartHz: 880,
      filterEndHz: 210,
      filterQ: 1.8,
      accentFilterHz: 1220,
      sidechainBeats: true,
      subGain: 0.078,
    },
    pad: {
      style: 'analog-tri',
      triggerSteps: [0],
      durSteps: 14.8,
      attackSteps: 1.6,
      baseGain: 0.044,
      filterStartHz: 1050,
      filterEndHz: 540,
      detuneCents: 6,
    },
    arp: {
      style: 'synth-pluck',
      pattern: [0, -1, 2, -1, 1, -1, 3, -1, 0, -1, 2, 3, -1, 2, -1, -1],
      baseGain: 0.028,
      durMult: 1.15,
      filterStartHz: 1950,
      filterEndHz: 480,
      filterQ: 1.4,
      echoMix: 0,
      echoOnEvenBeats: false,
    },
    lead: {
      style: 'retro-hero',
      notes: {
        0: [74, 3],
        3: [77, 3],
        6: [76, 2],
        8: [74, 4],
        16: [70, 3],
        19: [74, 3],
        22: [72, 2],
        24: [69, 6],
        32: [72, 3],
        35: [76, 3],
        38: [74, 2],
        40: [79, 5],
        48: [72, 3],
        51: [74, 3],
        54: [76, 2],
        56: [72, 6],
        64: [74, 3],
        67: [77, 3],
        70: [81, 2],
        72: [79, 5],
        80: [81, 3],
        83: [79, 3],
        86: [77, 2],
        88: [76, 6],
        96: [79, 3],
        99: [76, 3],
        102: [74, 2],
        104: [72, 5],
        112: [76, 4],
        116: [73, 4],
        120: [76, 4],
      },
      baseGain: 0.044,
      filterStartHz: 2050,
      filterEndHz: 950,
      detuneCents: 5,
      echoMix: 0,
    },
  },

  /**
   * 3. CITADEL INDUSTRIAL — 126 BPM E Minor dark cyberpunk synth-rock (completely rebuilt!)
   * Progression: Em -> C -> D -> Bm | Em -> C -> Am -> B
   */
  'citadel-industrial': {
    meta: CITADEL_INDUSTRIAL_META,
    barRoots: [40, 36, 38, 35, 40, 36, 33, 35],
    barChords: [
      [52, 55, 59], // Em
      [48, 52, 55], // C
      [50, 54, 57], // D
      [47, 50, 54], // Bm
      [52, 55, 59], // Em
      [48, 52, 55], // C
      [45, 48, 52], // Am
      [47, 51, 54], // B (clean dramatic harmonic V -> Em!)
    ],
    barArps: [
      [64, 67, 71, 76], // Em
      [60, 64, 67, 72], // C
      [62, 66, 69, 74], // D
      [59, 62, 66, 71], // Bm
      [64, 67, 71, 76], // Em
      [60, 64, 67, 72], // C
      [57, 60, 64, 69], // Am
      [59, 63, 66, 71], // B
    ],
    kick: {
      style: 'industrial-stomp',
      // Rock-solid stomping groove locked 1:1 with the bass riff (0, 6, 8, 14)
      steps: [1.1, 0, 0, 0, 0, 0, 0.88, 0, 1.04, 0, 0, 0, 0, 0, 0.88, 0],
      layer2Steps: [1.12, 0, 0, 0, 0, 0, 0.92, 0, 1.08, 0, 0.56, 0, 0, 0, 0.92, 0],
      turnaroundBars: [3, 7],
      turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.84, 0, 0.92, 0],
      startHz: 138,
      endHz: 42,
      pitchDurMult: 0.48,
      ampDurMult: 0.98,
      baseGain: 0.2,
      clickHz: 380,
      clickGain: 0.05,
      drive: true,
    },
    snare: {
      style: 'industrial-clang',
      steps: [0, 0, 0, 0, 1.04, 0, 0, 0, 0, 0, 0, 0, 1.04, 0, 0, 0],
      layer1Steps: [0, 0, 0, 0, 1.05, 0, 0, 0, 0, 0, 0, 0, 1.05, 0, 0, 0.34],
      fillBars: [3, 7],
      fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.0, 0, 0.64, 0.78],
      bodyStartHz: 185,
      bodyEndHz: 108,
      noiseFreqHz: 1520,
      noiseQ: 1.1,
      baseGain: 0.112,
      durMult: 1.04,
    },
    hat: {
      style: 'metallic-clang',
      // Crisp studio 8th hats (zero pitched metallic clang!)
      steps: [0.58, 0, 0.72, 0, 0.58, 0, 0.72, 0, 0.58, 0, 0.76, 0, 0.58, 0, 0.76, 0],
      layer2Steps: [0.64, 0, 0.8, 0.28, 0.64, 0, 0.8, 0, 0.64, 0, 0.84, 0.28, 0.64, 0, 0.84, 0.32],
      openFreqHz: 8000,
      closedFreqHz: 9800,
      baseGain: 0.036,
      crashOnSection: true,
    },
    bass: {
      style: 'industrial-grit',
      // Locked 1:1 to stomp kick (0, 6, 8, 14) with punchy offbeat drive (2, 10)
      steps: [
        b(0, { accent: true, durSteps: 1.8 }),
        null,
        b(0, { durSteps: 1.4, vel: 0.8 }),
        null,
        null,
        null,
        b(7, { accent: true, durSteps: 1.6 }),
        null,
        b(0, { accent: true, durSteps: 1.8 }),
        null,
        b(12, { durSteps: 1.4, vel: 0.85 }),
        null,
        null,
        null,
        b(7, { accent: true, durSteps: 1.6 }),
        null,
      ],
      baseGain: 0.104,
      filterStartHz: 860,
      filterEndHz: 210,
      filterQ: 2.0,
      accentFilterHz: 1150,
      sidechainBeats: true,
      subGain: 0.076,
      drive: true,
    },
    pad: {
      style: 'dark-drone',
      triggerSteps: [0],
      durSteps: 14.5,
      attackSteps: 1.4,
      baseGain: 0.038,
      filterStartHz: 950,
      filterEndHz: 380,
      detuneCents: 6,
    },
    arp: {
      style: 'metallic-seq',
      pattern: [0, -1, -1, 2, -1, -1, 1, -1, 0, -1, 3, -1, -1, 2, -1, -1],
      baseGain: 0.026,
      durMult: 1.05,
      filterStartHz: 1850,
      filterEndHz: 440,
      filterQ: 1.5,
      echoMix: 0,
      echoOnEvenBeats: false,
    },
    lead: {
      style: 'phrygian-saw',
      notes: {
        0: [76, 4],
        6: [79, 4],
        10: [76, 4],
        16: [72, 4],
        20: [74, 2],
        22: [76, 6],
        32: [74, 4],
        38: [78, 4],
        42: [76, 4],
        48: [71, 6],
        56: [74, 4],
        64: [83, 4],
        70: [79, 4],
        74: [76, 4],
        80: [79, 4],
        84: [76, 4],
        88: [72, 6],
        96: [81, 4],
        102: [79, 4],
        106: [76, 4],
        112: [78, 6],
        120: [75, 4],
      },
      baseGain: 0.044,
      filterStartHz: 1950,
      filterEndHz: 860,
      detuneCents: 6,
      echoMix: 0,
    },
  },

  /**
   * 4. SKY AURORA — 112 BPM F# Minor silky liquid breakbeat & floating choir
   * Progression: F#m7 -> Dadd9 -> A -> E | F#m7 -> Bm7 -> Dadd9 -> E
   */
  'sky-aurora': {
    meta: SKY_AURORA_META,
    barRoots: [42, 38, 45, 40, 42, 47, 38, 40],
    barChords: [
      [54, 57, 61, 64], // F#m7
      [50, 54, 57, 64], // Dadd9 (zero semitone rub)
      [57, 61, 64], // A
      [52, 56, 59], // E
      [54, 57, 61, 64], // F#m7
      [54, 59, 62, 69], // Bm7
      [50, 54, 57, 64], // Dadd9
      [52, 56, 59, 64], // E
    ],
    barArps: [
      [66, 69, 73, 76], // F#4 A4 C#5 E5
      [62, 66, 69, 74], // D4 F#4 A4 D5
      [69, 73, 76, 81], // A4 C#5 E5 A5
      [64, 68, 71, 76], // E4 G#4 B4 E5
      [66, 69, 73, 78], // F#4 A4 C#5 F#5
      [71, 74, 78, 81], // B4 D5 F#5 A5
      [62, 66, 69, 74], // D4 F#4 A4 D5
      [64, 68, 71, 76], // E4 G#4 B4 E5
    ],
    kick: {
      style: 'liquid-break',
      steps: [0.98, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.88, 0, 0, 0, 0, 0],
      layer1Steps: [1.0, 0, 0, 0, 0, 0, 0.62, 0, 0, 0, 0.9, 0, 0, 0, 0, 0],
      layer2Steps: [1.04, 0, 0, 0, 0, 0, 0.68, 0, 0, 0, 0.94, 0, 0, 0, 0.52, 0],
      turnaroundBars: [3, 7],
      turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0],
      startHz: 124,
      endHz: 44,
      pitchDurMult: 0.48,
      ampDurMult: 1.06,
      baseGain: 0.17,
      clickHz: 310,
      clickGain: 0.032,
    },
    snare: {
      style: 'airy-rim',
      steps: [0, 0, 0, 0, 0.86, 0, 0, 0, 0, 0, 0, 0, 0.9, 0, 0, 0],
      layer1Steps: [0, 0, 0, 0, 0.9, 0, 0, 0.3, 0, 0, 0, 0, 0.92, 0, 0, 0.32],
      fillBars: [7],
      fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.4, 0.52, 0.6],
      bodyStartHz: 205,
      bodyEndHz: 124,
      noiseFreqHz: 1950,
      noiseQ: 1.2,
      baseGain: 0.084,
      durMult: 0.92,
    },
    hat: {
      style: 'glass-shaker',
      steps: [0.34, 0, 0.66, 0, 0.34, 0, 0.66, 0, 0.34, 0, 0.72, 0, 0.34, 0, 0.66, 0],
      layer1Steps: [0.4, 0, 0.74, 0.28, 0.4, 0, 0.74, 0.28, 0.4, 0, 0.78, 0.28, 0.4, 0, 0.74, 0.3],
      openFreqHz: 8600,
      closedFreqHz: 10400,
      baseGain: 0.032,
      crashOnSection: true,
    },
    bass: {
      style: 'liquid-sub',
      steps: [
        b(0, { durSteps: 5.5, vel: 0.96 }),
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        b(0, { durSteps: 3.6, vel: 0.88, slideToSemi: 7 }),
        null,
        null,
        null,
        b(7, { durSteps: 1.8, vel: 0.74 }),
        null,
      ],
      baseGain: 0.092,
      filterStartHz: 620,
      filterEndHz: 240,
      filterQ: 1.2,
      accentFilterHz: 820,
      sidechainBeats: true,
      subGain: 0.082,
    },
    pad: {
      style: 'aurora-choir',
      triggerSteps: [0],
      durSteps: 15.0,
      attackSteps: 2.2,
      baseGain: 0.046,
      filterStartHz: 1220,
      filterEndHz: 680,
      detuneCents: 7,
    },
    arp: {
      style: 'fm-bell',
      pattern: [0, -1, -1, 2, -1, -1, 3, -1, -1, 1, -1, 2, -1, -1, 3, -1],
      baseGain: 0.026,
      durMult: 1.65,
      filterStartHz: 1950,
      filterEndHz: 640,
      filterQ: 1.0,
      echoMix: 0,
      echoOnEvenBeats: false,
    },
    lead: {
      style: 'sky-bell-lead',
      notes: {
        0: [78, 4],
        4: [80, 2],
        6: [81, 4],
        10: [76, 4],
        16: [78, 4],
        22: [73, 4],
        26: [74, 4],
        32: [76, 4],
        36: [81, 4],
        40: [80, 5],
        48: [80, 5],
        54: [76, 6],
        64: [85, 4],
        68: [83, 2],
        70: [81, 4],
        74: [78, 4],
        80: [83, 4],
        86: [78, 4],
        90: [74, 4],
        96: [81, 4],
        102: [78, 4],
        106: [73, 4],
        112: [76, 4],
        116: [80, 6],
      },
      baseGain: 0.04,
      filterStartHz: 2050,
      filterEndHz: 1020,
      detuneCents: 5,
      echoMix: 0,
    },
  },

  /**
   * 5. TRAIN DESPERADO — 138 BPM G Minor crisp Western Rock / DnB hybrid
   * Progression: Gm -> Gm -> Eb -> F | Gm -> Cm -> Eb -> D
   */
  'train-desperado': {
    meta: TRAIN_DESPERADO_META,
    barRoots: [43, 43, 39, 41, 43, 36, 39, 38],
    barChords: [
      [55, 58, 62], // Gm
      [55, 58, 62], // Gm
      [51, 55, 58], // Eb
      [53, 57, 60], // F
      [55, 58, 62], // Gm
      [48, 51, 55], // Cm
      [51, 55, 58], // Eb
      [50, 54, 57], // D (clean Western V -> Gm!)
    ],
    barArps: [
      [67, 70, 74, 79], // Gm
      [67, 70, 74, 77], // Gm7
      [63, 67, 70, 75], // Eb
      [65, 69, 72, 77], // F
      [67, 70, 74, 79], // Gm
      [60, 63, 67, 72], // Cm
      [63, 67, 70, 75], // Eb
      [62, 66, 69, 74], // D
    ],
    kick: {
      style: 'dnb-punch',
      steps: [1.08, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.96, 0, 0, 0, 0, 0],
      layer2Steps: [1.1, 0, 0, 0, 0, 0, 0.52, 0, 0, 0, 0.98, 0, 0, 0, 0.56, 0],
      turnaroundBars: [3, 7],
      turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.96, 0, 0, 0, 0.72, 0],
      startHz: 142,
      endHz: 46,
      pitchDurMult: 0.45,
      ampDurMult: 0.9,
      baseGain: 0.195,
      clickHz: 390,
      clickGain: 0.048,
    },
    snare: {
      style: 'dnb-snap',
      steps: [0, 0, 0, 0, 1.02, 0, 0, 0, 0, 0, 0, 0, 1.02, 0, 0, 0],
      layer1Steps: [0, 0, 0, 0, 1.04, 0, 0, 0.32, 0, 0.34, 0, 0, 1.04, 0, 0, 0.34],
      fillBars: [3, 7],
      fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.04, 0, 0.62, 0.78],
      bodyStartHz: 215,
      bodyEndHz: 126,
      noiseFreqHz: 1850,
      noiseQ: 1.05,
      baseGain: 0.112,
      durMult: 0.94,
    },
    hat: {
      style: 'rail-clack',
      // Crisp driving 8th & ghost 16th hats (zero pitched beeps!)
      steps: [0.68, 0, 0.58, 0, 0.68, 0, 0.58, 0, 0.68, 0, 0.58, 0, 0.68, 0, 0.64, 0],
      layer1Steps: [0.74, 0.28, 0.64, 0.28, 0.74, 0.28, 0.64, 0.28, 0.74, 0.28, 0.64, 0.28, 0.74, 0.28, 0.7, 0.34],
      openFreqHz: 8400,
      closedFreqHz: 10200,
      baseGain: 0.036,
      crashOnSection: true,
    },
    bass: {
      style: 'western-twang',
      // Locked tightly to DnB kick (0, 10) with driving Western pickup (6, 14)
      steps: [
        b(0, { accent: true, durSteps: 2.2 }),
        null,
        null,
        null,
        null,
        null,
        b(7, { durSteps: 1.6, vel: 0.84 }),
        null,
        null,
        null,
        b(0, { accent: true, durSteps: 2.0 }),
        null,
        null,
        null,
        b(7, { durSteps: 1.4, vel: 0.82 }),
        null,
      ],
      baseGain: 0.105,
      filterStartHz: 1120,
      filterEndHz: 260,
      filterQ: 1.8,
      accentFilterHz: 1450,
      sidechainBeats: true,
      subGain: 0.072,
    },
    pad: {
      style: 'western-tremolo',
      // Offbeat muted warm Western chord chops (min gap 4 >> 1.5)
      triggerSteps: [2, 6, 10, 14],
      durSteps: 1.5,
      attackSteps: 0.18,
      baseGain: 0.038,
      filterStartHz: 1250,
      filterEndHz: 480,
      detuneCents: 5,
    },
    arp: {
      style: 'western-pluck',
      pattern: [0, -1, 2, -1, -1, 1, -1, 3, 0, -1, -1, 2, -1, 1, -1, -1],
      baseGain: 0.028,
      durMult: 0.95,
      filterStartHz: 1950,
      filterEndHz: 520,
      filterQ: 1.5,
      echoMix: 0,
      echoOnEvenBeats: false,
    },
    lead: {
      style: 'outlaw-guitar',
      notes: {
        0: [79, 3],
        3: [82, 3],
        6: [79, 2],
        8: [77, 4],
        16: [79, 4],
        22: [77, 2],
        24: [79, 5],
        32: [82, 3],
        35: [84, 3],
        38: [82, 2],
        40: [79, 5],
        48: [77, 3],
        51: [79, 3],
        54: [77, 2],
        56: [74, 6],
        64: [86, 3],
        67: [82, 3],
        70: [84, 2],
        72: [79, 5],
        80: [84, 3],
        83: [82, 3],
        86: [79, 2],
        88: [75, 6],
        96: [82, 4],
        100: [79, 4],
        104: [75, 5],
        112: [81, 4],
        116: [78, 4],
        120: [81, 4],
      },
      baseGain: 0.044,
      filterStartHz: 2100,
      filterEndHz: 940,
      detuneCents: 5,
      echoMix: 0,
    },
  },

  /**
   * 6. FOUNDRY OVERDRIVE — 134 BPM C Minor sleek dark cyberpunk electro
   * Progression: Cm -> Cm -> Ab -> Bb | Cm -> Fm -> Ab -> G
   */
  'foundry-overdrive': {
    meta: FOUNDRY_OVERDRIVE_META,
    barRoots: [36, 36, 32, 34, 36, 41, 32, 31],
    barChords: [
      [48, 51, 55], // Cm
      [48, 51, 55], // Cm
      [44, 48, 51], // Ab
      [46, 50, 53], // Bb
      [48, 51, 55], // Cm
      [53, 56, 60], // Fm
      [44, 48, 51], // Ab
      [43, 47, 50], // G
    ],
    barArps: [
      [60, 63, 67, 72], // Cm
      [60, 63, 67, 70], // Cm7
      [56, 60, 63, 68], // Ab
      [58, 62, 65, 70], // Bb
      [60, 63, 67, 72], // Cm
      [65, 68, 72, 77], // Fm
      [56, 60, 63, 68], // Ab
      [55, 59, 62, 67], // G
    ],
    kick: {
      style: 'acid-techno',
      steps: [1.08, 0, 0, 0, 1.0, 0, 0, 0, 1.04, 0, 0, 0, 1.0, 0, 0, 0],
      turnaroundBars: [3, 7],
      turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.02, 0, 0.76, 0],
      startHz: 138,
      endHz: 42,
      pitchDurMult: 0.46,
      ampDurMult: 0.94,
      baseGain: 0.195,
      clickHz: 360,
      clickGain: 0.048,
      drive: true,
    },
    snare: {
      style: 'foundry-anvil',
      steps: [0, 0, 0, 0, 0.96, 0, 0, 0, 0, 0, 0, 0, 0.96, 0, 0, 0],
      fillBars: [7],
      fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.98, 0, 0.62, 0.76],
      bodyStartHz: 190,
      bodyEndHz: 112,
      noiseFreqHz: 1680,
      noiseQ: 1.15,
      baseGain: 0.105,
      durMult: 0.96,
    },
    hat: {
      style: 'industrial-hat',
      steps: [0, 0.28, 0.84, 0.28, 0, 0.28, 0.84, 0.28, 0, 0.28, 0.84, 0.28, 0, 0.28, 0.84, 0.34],
      openFreqHz: 8400,
      closedFreqHz: 10200,
      baseGain: 0.036,
      crashOnSection: true,
    },
    bass: {
      style: 'acid-303',
      // Warm controlled resonant analog bass (filterQ <= 2.6, filterStartHz <= 1150)
      steps: [
        b(0, { durSteps: 1.2, vel: 0.84 }),
        null,
        b(12, { accent: true, durSteps: 1.3 }),
        null,
        b(0, { durSteps: 1.2, vel: 0.84 }),
        null,
        b(7, { durSteps: 1.2 }),
        null,
        b(0, { durSteps: 1.2, vel: 0.84 }),
        null,
        b(12, { accent: true, slideToSemi: 7, durSteps: 1.3 }),
        null,
        b(0, { durSteps: 1.2, vel: 0.84 }),
        null,
        b(7, { accent: true, durSteps: 1.1 }),
        b(0, { durSteps: 0.85, vel: 0.78 }),
      ],
      baseGain: 0.1,
      filterStartHz: 960,
      filterEndHz: 220,
      filterQ: 2.4,
      accentFilterHz: 1150,
      sidechainBeats: true,
      subGain: 0.072,
      drive: true,
    },
    pad: {
      style: 'reactor-pad',
      triggerSteps: [0],
      durSteps: 14.5,
      attackSteps: 1.6,
      baseGain: 0.038,
      filterStartHz: 1020,
      filterEndHz: 420,
      detuneCents: 7,
    },
    arp: {
      style: 'acid-blip',
      pattern: [0, -1, -1, 2, -1, -1, 3, -1, 0, -1, 2, -1, -1, 3, -1, -1],
      baseGain: 0.026,
      durMult: 0.92,
      filterStartHz: 1900,
      filterEndHz: 480,
      filterQ: 1.7,
      echoMix: 0,
      echoOnEvenBeats: false,
    },
    lead: {
      style: 'reactor-lead',
      notes: {
        0: [72, 3],
        3: [75, 3],
        6: [74, 2],
        8: [72, 4],
        16: [79, 4],
        22: [75, 4],
        26: [72, 4],
        32: [75, 4],
        38: [72, 4],
        42: [75, 4],
        48: [74, 6],
        56: [70, 4],
        64: [84, 3],
        67: [79, 3],
        70: [82, 2],
        72: [79, 5],
        80: [80, 4],
        86: [77, 4],
        90: [75, 4],
        96: [79, 4],
        102: [75, 4],
        106: [79, 4],
        112: [83, 4],
        116: [79, 6],
      },
      baseGain: 0.042,
      filterStartHz: 2050,
      filterEndHz: 880,
      detuneCents: 6,
      echoMix: 0,
    },
  },

  /**
   * 7. SPEEDRUN HYPER — 144 BPM B Minor bright uplifting future-trance groove
   * Progression: Bm -> G -> D -> A | Bm -> G -> Em -> F#m
   */
  'speedrun-hyper': {
    meta: SPEEDRUN_HYPER_META,
    barRoots: [35, 31, 38, 33, 35, 31, 40, 42],
    barChords: [
      [59, 62, 66], // Bm
      [55, 59, 62], // G
      [50, 54, 57], // D
      [57, 61, 64], // A
      [59, 62, 66], // Bm
      [55, 59, 62], // G
      [52, 55, 59], // Em
      [54, 57, 61], // F#m
    ],
    barArps: [
      [71, 74, 78, 83], // Bm
      [67, 71, 74, 79], // G
      [62, 66, 69, 74], // D
      [69, 73, 76, 81], // A
      [71, 74, 78, 83], // Bm
      [67, 71, 74, 79], // G
      [64, 67, 71, 76], // Em
      [66, 69, 73, 78], // F#m
    ],
    kick: {
      style: 'trance-punch',
      steps: [1.06, 0, 0, 0, 0.98, 0, 0, 0, 1.0, 0, 0, 0, 0.98, 0, 0, 0],
      turnaroundBars: [7],
      turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.0, 0, 0.78, 0],
      startHz: 142,
      endHz: 46,
      pitchDurMult: 0.44,
      ampDurMult: 0.88,
      baseGain: 0.19,
      clickHz: 410,
      clickGain: 0.048,
    },
    snare: {
      style: 'hyper-clap',
      steps: [0, 0, 0, 0, 0.94, 0, 0, 0, 0, 0, 0, 0, 0.94, 0, 0, 0],
      fillBars: [3, 7],
      fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.96, 0, 0.62, 0.76],
      bodyStartHz: 215,
      bodyEndHz: 132,
      noiseFreqHz: 1950,
      noiseQ: 0.95,
      baseGain: 0.102,
      durMult: 0.9,
    },
    hat: {
      style: 'rapid-trance',
      steps: [0, 0.3, 0.82, 0.3, 0, 0.3, 0.82, 0.3, 0, 0.3, 0.82, 0.3, 0, 0.3, 0.82, 0.36],
      openFreqHz: 8600,
      closedFreqHz: 10500,
      baseGain: 0.036,
      crashOnSection: true,
    },
    bass: {
      style: 'trance-offbeat',
      // Bouncy sidechained offbeat future-trance bassline
      steps: [
        null,
        null,
        b(12, { accent: true, durSteps: 1.0 }),
        b(0, { durSteps: 0.95, vel: 0.9 }),
        null,
        null,
        b(12, { accent: true, durSteps: 1.0 }),
        b(0, { durSteps: 0.95, vel: 0.9 }),
        null,
        null,
        b(12, { accent: true, durSteps: 1.0 }),
        b(7, { durSteps: 0.95, vel: 0.88 }),
        null,
        null,
        b(12, { accent: true, durSteps: 1.0 }),
        b(7, { accent: true, durSteps: 0.95 }),
      ],
      baseGain: 0.102,
      filterStartHz: 980,
      filterEndHz: 240,
      filterQ: 1.8,
      accentFilterHz: 1280,
      sidechainBeats: true,
      subGain: 0.072,
    },
    pad: {
      style: 'trance-supersaw',
      // Warm short gated chord stabs (min cyclic gap 4 >= 2.2, zero overlap!)
      triggerSteps: [0, 6, 12],
      durSteps: 2.2,
      attackSteps: 0.25,
      baseGain: 0.038,
      filterStartHz: 1280,
      filterEndHz: 520,
      detuneCents: 7,
    },
    arp: {
      style: 'arcade-arp',
      pattern: [0, -1, 2, -1, 3, -1, 2, -1, 0, -1, 1, 2, -1, 3, -1, -1],
      baseGain: 0.028,
      durMult: 0.92,
      filterStartHz: 2050,
      filterEndHz: 600,
      filterQ: 1.3,
      echoMix: 0,
      echoOnEvenBeats: false,
    },
    lead: {
      style: 'chip-hyper',
      notes: {
        0: [78, 2],
        2: [81, 2],
        4: [83, 4],
        10: [78, 4],
        16: [79, 4],
        20: [83, 4],
        24: [86, 5],
        32: [81, 4],
        36: [78, 4],
        40: [74, 5],
        48: [76, 4],
        52: [81, 4],
        56: [85, 5],
        64: [83, 2],
        66: [85, 2],
        68: [86, 4],
        74: [83, 4],
        80: [86, 4],
        84: [83, 4],
        88: [79, 5],
        96: [83, 4],
        100: [86, 4],
        104: [88, 5],
        112: [85, 4],
        116: [81, 4],
        120: [85, 5],
      },
      baseGain: 0.042,
      filterStartHz: 2200,
      filterEndHz: 1050,
      detuneCents: 5,
      echoMix: 0,
    },
  },

  /**
   * 8. BOSS OVERLORD — 132 BPM F Minor epic cinematic war anthem
   * Progression: Fm -> Db -> Bbm -> C | Fm -> Db -> Eb -> C
   */
  'boss-overlord': {
    meta: BOSS_OVERLORD_META,
    barRoots: [41, 37, 34, 36, 41, 37, 39, 36],
    barChords: [
      [53, 56, 60], // Fm
      [49, 53, 56], // Db
      [46, 49, 53], // Bbm
      [48, 52, 55], // C (monumental harmonic V -> Fm!)
      [53, 56, 60], // Fm
      [49, 53, 56], // Db
      [51, 55, 58], // Eb
      [48, 52, 55], // C
    ],
    barArps: [
      [65, 68, 72, 77], // Fm
      [61, 65, 68, 73], // Db
      [58, 61, 65, 70], // Bbm
      [60, 64, 67, 72], // C
      [65, 68, 72, 77], // Fm
      [61, 65, 68, 73], // Db
      [63, 67, 70, 75], // Eb
      [60, 64, 67, 72], // C
    ],
    kick: {
      style: 'war-double',
      // Heavy cinematic war kick locked to 0, 6, 8, 10
      steps: [1.1, 0, 0, 0, 0, 0, 0.86, 0, 1.04, 0, 0.88, 0, 0, 0, 0, 0],
      layer1Steps: [1.12, 0, 0, 0, 0, 0, 0.88, 0, 1.06, 0, 0.9, 0, 0, 0, 0.72, 0],
      layer2Steps: [1.14, 0, 0.62, 0, 0, 0, 0.9, 0, 1.08, 0, 0.92, 0, 0, 0, 0.78, 0],
      turnaroundBars: [3, 7],
      turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.9, 0, 0.86, 0, 0.88, 0],
      startHz: 138,
      endHz: 40,
      pitchDurMult: 0.48,
      ampDurMult: 0.98,
      baseGain: 0.195,
      clickHz: 360,
      clickGain: 0.048,
      drive: true,
    },
    snare: {
      style: 'war-snare',
      steps: [0, 0, 0, 0, 1.06, 0, 0, 0, 0, 0, 0, 0, 1.06, 0, 0, 0],
      layer1Steps: [0, 0, 0, 0, 1.08, 0, 0, 0, 0, 0, 0, 0, 1.08, 0, 0, 0.42],
      fillBars: [3, 7],
      fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.06, 0, 0.68, 0.84],
      bodyStartHz: 180,
      bodyEndHz: 102,
      noiseFreqHz: 1550,
      noiseQ: 0.95,
      baseGain: 0.112,
      durMult: 1.12,
    },
    hat: {
      style: 'cymbal-ride',
      steps: [0.64, 0, 0.56, 0, 0.64, 0, 0.56, 0, 0.64, 0, 0.56, 0, 0.64, 0, 0.62, 0],
      layer2Steps: [0.72, 0, 0.64, 0, 0.72, 0, 0.64, 0, 0.72, 0, 0.64, 0, 0.72, 0, 0.7, 0],
      openFreqHz: 7800,
      closedFreqHz: 9600,
      baseGain: 0.036,
      crashOnSection: true,
    },
    bass: {
      style: 'boss-ostinato',
      // Deep pulsing sidechained cinematic bass locked 1:1 to war kick (0, 6, 8, 10)
      steps: [
        b(0, { accent: true, durSteps: 1.8 }),
        null,
        b(0, { durSteps: 1.4, vel: 0.78 }),
        null,
        null,
        null,
        b(7, { accent: true, durSteps: 1.6 }),
        null,
        b(0, { accent: true, durSteps: 1.6 }),
        null,
        b(12, { accent: true, durSteps: 1.6 }),
        null,
        null,
        null,
        b(7, { durSteps: 1.5, vel: 0.84 }),
        null,
      ],
      baseGain: 0.1,
      filterStartHz: 880,
      filterEndHz: 210,
      filterQ: 1.8,
      accentFilterHz: 1180,
      sidechainBeats: true,
      subGain: 0.076,
      drive: true,
    },
    pad: {
      style: 'boss-brass',
      // Majestic warm low-brass pad chords (min gap 8 >= 5.5, zero overlap!)
      triggerSteps: [0],
      intenseTriggerSteps: [0, 8],
      durSteps: 5.5,
      attackSteps: 0.75,
      baseGain: 0.038,
      filterStartHz: 1240,
      filterEndHz: 460,
      detuneCents: 6,
    },
    arp: {
      style: 'war-ostinato',
      pattern: [0, -1, -1, 2, -1, -1, 3, -1, 0, -1, 2, -1, -1, 1, -1, -1],
      baseGain: 0.025,
      durMult: 1.0,
      filterStartHz: 1850,
      filterEndHz: 520,
      filterQ: 1.4,
      echoMix: 0,
      echoOnEvenBeats: false,
    },
    lead: {
      style: 'boss-choir-brass',
      notes: {
        0: [77, 4],
        6: [80, 4],
        10: [77, 4],
        16: [73, 4],
        20: [77, 4],
        24: [80, 6],
        32: [82, 4],
        38: [80, 4],
        42: [77, 4],
        48: [79, 6],
        56: [76, 4],
        64: [84, 4],
        70: [82, 4],
        74: [80, 4],
        80: [80, 4],
        84: [77, 4],
        88: [73, 6],
        96: [82, 4],
        102: [79, 4],
        106: [75, 4],
        112: [79, 6],
        120: [76, 4],
      },
      baseGain: 0.044,
      filterStartHz: 2050,
      filterEndHz: 920,
      detuneCents: 6,
      echoMix: 0,
    },
  },
  ...ALBUM_TRACK_SCORES,
};

export function getMusicTrackScore(id: MusicTrackId): MusicTrackScore {
  return MUSIC_TRACK_SCORES[id] ?? MUSIC_TRACK_SCORES['plaza-synthwave'];
}
