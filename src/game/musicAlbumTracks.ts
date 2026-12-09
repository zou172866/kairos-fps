import type {
  BassStep,
  MelodyNoteTuple,
  MusicTrackScore,
  TrackSectionDef,
} from './musicTracks';
import type { MusicTrackMeta } from './types';

export type AlbumTrackId =
  | 'delve-noir'
  | 'tower-ascension'
  | 'orbital-drift'
  | 'jade-blade'
  | 'kairos-finale';

const b = (
  semi: number,
  opts?: { accent?: boolean; slideToSemi?: number; durSteps?: number; vel?: number }
): BassStep => ({
  semi,
  ...(opts ?? {}),
});

/** Format seconds into mm:ss for UI display */
export function formatTrackDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const rounded = Math.round(sec);
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

/** Compute exact full-length duration (seconds) from arrangement sequence & BPM */
export function computeTrackDurationSec(score: MusicTrackScore): number {
  const sectionsCount = score.arrangement ? score.arrangement.sequence.length : 1;
  const totalBars = sectionsCount * 8;
  return (totalBars * 4 * 60) / score.meta.bpm;
}

/* ============================================================================
 * 1. DELVE NOIR — 《雨夜秘库 · Rain Vault Noir》
 *    96 BPM · C Minor · 56 Bars (7 Sections) · 2:20
 *    治愈雨夜 Lo-fi / Jazz-Hop × 潜行氛围（暖电钢琴 Rhodes + 柔刷鼓 + 爵士暖笛 + 立体声柔弦）
 * ============================================================================ */

const DELVE_NOIR_META: MusicTrackMeta = {
  id: 'delve-noir',
  name: '雨夜秘库',
  subtitle: '雨夜 Lo-fi 爵士电钢',
  bpm: 96,
  keyLabel: 'C Minor',
  rootMidi: 60,
  scaleIntervals: [0, 2, 3, 5, 7, 10],
  accentHex: '#60a5fa',
  isFullAlbum: true,
  durationSec: 140,
  styleTag: '雨夜 Lo-fi',
};

const delveIntroRoots: readonly [number, number, number, number, number, number, number, number] = [
  36, 32, 41, 43, 36, 32, 41, 43,
];
const delveIntroChords: TrackSectionDef['barChords'] = [
  [48, 51, 55, 58, 62], // Cm9 (warm open voicing)
  [44, 51, 55, 60], // Abmaj7
  [41, 48, 51, 55, 60], // Fm9
  [43, 50, 53, 60], // G7sus4
  [48, 51, 55, 58, 62], // Cm9
  [44, 51, 55, 60], // Abmaj7
  [41, 48, 51, 55, 60], // Fm9
  [43, 50, 53, 59], // G7 (gentle warm resolution)
];
const delveIntroArps: TrackSectionDef['barArps'] = [
  [60, 63, 67, 74], // C4 Eb4 G4 D5
  [60, 63, 67, 72], // C4 Eb4 G4 C5
  [60, 65, 67, 72], // C4 F4 G4 C5
  [60, 62, 67, 74], // C4 D4 G4 D5
  [60, 63, 67, 75], // C4 Eb4 G4 Eb5
  [63, 67, 72, 75], // Eb4 G4 C5 Eb5
  [60, 65, 68, 72], // C4 F4 Ab4 C5
  [62, 65, 67, 74], // D4 F4 G4 D5
];

const delveVerseRoots: readonly [number, number, number, number, number, number, number, number] = [
  36, 41, 46, 39, 44, 41, 38, 43,
];
const delveVerseChords: TrackSectionDef['barChords'] = [
  [48, 51, 55, 58, 62], // Cm9
  [41, 48, 51, 55, 60], // Fm9
  [46, 53, 56, 60, 62], // Bb9
  [51, 55, 58, 62], // Ebmaj7
  [44, 51, 55, 60], // Abmaj7
  [41, 48, 51, 55, 60], // Fm9
  [50, 53, 56, 60], // Dm7b5
  [43, 50, 53, 59], // G7
];
const delveVerseArps: TrackSectionDef['barArps'] = [
  [63, 67, 70, 74], // Eb4 G4 Bb4 D5
  [60, 63, 67, 72], // C4 Eb4 G4 C5
  [62, 65, 68, 72], // D4 F4 Ab4 C5
  [62, 67, 70, 75], // D4 G4 Bb4 Eb5
  [60, 63, 67, 72], // C4 Eb4 G4 C5
  [60, 65, 68, 72], // C4 F4 Ab4 C5
  [60, 62, 65, 68], // C4 D4 F4 Ab4
  [62, 65, 67, 71], // D4 F4 G4 B4
];

const delveChorusRoots: readonly [number, number, number, number, number, number, number, number] = [
  44, 46, 36, 43, 41, 46, 39, 43,
];
const delveChorusChords: TrackSectionDef['barChords'] = [
  [44, 51, 55, 60, 63], // Abmaj7
  [46, 53, 58, 60, 62], // Bbadd9
  [48, 51, 55, 58, 62], // Cm9
  [43, 50, 53, 58, 62], // Gm7
  [41, 48, 51, 55, 60], // Fm9
  [46, 53, 56, 60, 62], // Bb9
  [51, 55, 58, 62, 67], // Ebmaj7
  [43, 50, 53, 60], // G7sus4
];
const delveChorusArps: TrackSectionDef['barArps'] = [
  [63, 67, 72, 75], // Eb4 G4 C5 Eb5
  [62, 65, 70, 74], // D4 F4 Bb4 D5
  [63, 67, 70, 74], // Eb4 G4 Bb4 D5
  [62, 65, 67, 70], // D4 F4 G4 Bb4
  [60, 65, 68, 72], // C4 F4 Ab4 C5
  [62, 65, 68, 74], // D4 F4 Ab4 D5
  [63, 67, 70, 75], // Eb4 G4 Bb4 Eb5
  [62, 65, 67, 74], // D4 F4 G4 D5
];

const delveBridgeRoots: readonly [number, number, number, number, number, number, number, number] = [
  41, 39, 37, 36, 41, 44, 46, 43,
];
const delveBridgeChords: TrackSectionDef['barChords'] = [
  [41, 48, 51, 55, 60], // Fm9
  [51, 55, 58, 62], // Ebmaj7
  [49, 53, 56, 60], // Dbmaj7 (noir warmth!)
  [48, 51, 55, 58, 62], // Cm9
  [41, 48, 51, 55, 60], // Fm9
  [44, 51, 55, 60], // Abmaj7
  [46, 53, 58, 60, 62], // Bbadd9
  [43, 50, 53, 59], // G7
];
const delveBridgeArps: TrackSectionDef['barArps'] = [
  [60, 63, 67, 72],
  [62, 67, 70, 75],
  [60, 65, 68, 72],
  [63, 67, 70, 74],
  [60, 65, 67, 72],
  [63, 67, 72, 75],
  [62, 65, 70, 74],
  [62, 65, 67, 71],
];

const delveVerseALead: Record<number, MelodyNoteTuple> = {
  0: [75, 5, 0.85], // Eb5
  6: [74, 2, 0.78], // D5
  8: [72, 6, 0.82], // C5
  16: [70, 4, 0.8], // Bb4
  20: [72, 4, 0.84], // C5
  24: [67, 6, 0.76], // G4
  34: [72, 4, 0.82], // C5
  38: [74, 2, 0.8], // D5
  40: [75, 6, 0.88], // Eb5
  48: [74, 5, 0.84], // D5
  54: [70, 4, 0.78], // Bb4
  64: [72, 5, 0.86], // C5
  70: [75, 3, 0.88], // Eb5
  74: [79, 5, 0.92], // G5
  80: [77, 4, 0.85], // F5
  84: [75, 4, 0.82], // Eb5
  88: [72, 6, 0.8], // C5
  96: [74, 5, 0.84], // D5
  102: [72, 3, 0.78], // C5
  106: [68, 4, 0.76], // Ab4
  112: [71, 6, 0.84], // B4
  120: [74, 5, 0.8], // D5
};

const delveVerseBLead: Record<number, MelodyNoteTuple> = {
  0: [79, 5, 0.92], // G5
  6: [77, 2, 0.84], // F5
  8: [75, 4, 0.88], // Eb5
  12: [74, 4, 0.82], // D5
  16: [72, 6, 0.86], // C5
  24: [75, 4, 0.84], // Eb5
  28: [77, 4, 0.88], // F5
  32: [74, 6, 0.9], // D5
  40: [70, 4, 0.82], // Bb4
  44: [72, 4, 0.84], // C5
  48: [75, 6, 0.9], // Eb5
  56: [79, 5, 0.92], // G5
  64: [80, 5, 0.94], // Ab5
  70: [79, 3, 0.88], // G5
  74: [75, 5, 0.86], // Eb5
  80: [77, 4, 0.88], // F5
  84: [75, 4, 0.84], // Eb5
  88: [72, 6, 0.82], // C5
  96: [74, 4, 0.86], // D5
  100: [77, 4, 0.9], // F5
  104: [75, 4, 0.86], // Eb5
  112: [74, 6, 0.9], // D5
  120: [79, 6, 0.94], // G5
};

const delveChorusLead: Record<number, MelodyNoteTuple> = {
  0: [79, 5, 0.96], // G5
  6: [75, 3, 0.88], // Eb5
  10: [72, 5, 0.86], // C5
  16: [74, 5, 0.94], // D5
  22: [77, 3, 0.9], // F5
  26: [74, 5, 0.86], // D5
  32: [75, 6, 0.96], // Eb5
  38: [79, 4, 0.94], // G5
  42: [74, 5, 0.88], // D5
  48: [74, 5, 0.9], // D5
  54: [70, 3, 0.84], // Bb4
  58: [72, 5, 0.84], // C5
  64: [77, 5, 0.95], // F5
  70: [75, 3, 0.9], // Eb5
  74: [72, 5, 0.88], // C5
  80: [74, 4, 0.92], // D5
  84: [77, 4, 0.95], // F5
  88: [80, 6, 0.98], // Ab5
  96: [79, 6, 0.98], // G5
  102: [75, 4, 0.9], // Eb5
  106: [74, 4, 0.88], // D5
  112: [72, 6, 0.92], // C5
  120: [74, 6, 0.88], // D5
};

const delveChorusCounter: Record<number, MelodyNoteTuple> = {
  0: [72, 12, 0.72], // C5
  16: [70, 12, 0.72], // Bb4
  32: [70, 12, 0.74], // Bb4
  48: [67, 12, 0.72], // G4
  64: [72, 12, 0.76], // C5
  80: [74, 12, 0.78], // D5
  96: [75, 12, 0.8], // Eb5
  112: [74, 12, 0.76], // D5
};

const delveBridgeLead: Record<number, MelodyNoteTuple> = {
  0: [72, 6, 0.82],
  8: [75, 6, 0.84],
  16: [74, 8, 0.8],
  26: [70, 5, 0.76],
  32: [72, 6, 0.84], // over Dbmaj7 (C5 = maj7 shimmer!)
  40: [68, 6, 0.78], // Ab4
  48: [70, 8, 0.82],
  58: [74, 5, 0.8],
  64: [75, 6, 0.86],
  72: [77, 6, 0.88],
  80: [79, 8, 0.9],
  96: [77, 6, 0.88],
  104: [74, 6, 0.84],
  112: [71, 8, 0.86],
  122: [74, 5, 0.88],
};

const delveChorusLiftLead: Record<number, MelodyNoteTuple> = {
  0: [84, 5, 1.0], // C6 shimmer!
  6: [79, 3, 0.94], // G5
  10: [75, 5, 0.9], // Eb5
  16: [82, 5, 0.98], // Bb5
  22: [77, 3, 0.92], // F5
  26: [74, 5, 0.88], // D5
  32: [79, 6, 0.98], // G5
  38: [82, 4, 0.96], // Bb5
  42: [79, 5, 0.92], // G5
  48: [77, 5, 0.92], // F5
  54: [74, 3, 0.88], // D5
  58: [75, 5, 0.88], // Eb5
  64: [80, 5, 0.98], // Ab5
  70: [79, 3, 0.94], // G5
  74: [75, 5, 0.9], // Eb5
  80: [77, 4, 0.94], // F5
  84: [79, 4, 0.96], // G5
  88: [82, 6, 1.0], // Bb5
  96: [84, 6, 1.0], // C6
  102: [79, 4, 0.92], // G5
  106: [75, 4, 0.9], // Eb5
  112: [74, 8, 0.94], // D5
  122: [72, 5, 0.86], // C5
};

const delveOutroLead: Record<number, MelodyNoteTuple> = {
  0: [75, 6, 0.78],
  8: [74, 6, 0.74],
  16: [72, 8, 0.74],
  32: [70, 6, 0.7],
  40: [67, 8, 0.68],
  64: [72, 8, 0.72],
  80: [75, 8, 0.72],
  96: [74, 8, 0.68],
  112: [72, 12, 0.64],
};

const DELVE_NOIR_SCORE: MusicTrackScore = {
  meta: DELVE_NOIR_META,
  barRoots: delveVerseRoots,
  barChords: delveVerseChords,
  barArps: delveVerseArps,
  kick: {
    style: 'lofi-warm',
    steps: [0.88, 0, 0, 0, 0, 0, 0, 0.42, 0, 0, 0.76, 0, 0, 0, 0, 0],
    layer1Steps: [0.92, 0, 0, 0, 0, 0, 0, 0.48, 0, 0, 0.82, 0, 0, 0, 0.36, 0],
    layer2Steps: [0.96, 0, 0, 0, 0, 0, 0.38, 0.52, 0, 0, 0.86, 0, 0, 0, 0.44, 0],
    turnaroundBars: [3, 7],
    turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.78, 0, 0, 0, 0.56, 0],
    startHz: 106,
    endHz: 42,
    pitchDurMult: 0.44,
    ampDurMult: 1.24,
    baseGain: 0.16,
    clickHz: 230,
    clickGain: 0.02,
  },
  snare: {
    style: 'lofi-rim',
    steps: [0, 0, 0, 0, 0.74, 0, 0, 0, 0, 0, 0, 0, 0.78, 0, 0, 0],
    layer1Steps: [0, 0, 0, 0, 0.76, 0, 0, 0.22, 0, 0, 0, 0, 0.82, 0, 0, 0.28],
    fillBars: [7],
    fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.8, 0, 0.42, 0.52],
    bodyStartHz: 225,
    bodyEndHz: 136,
    noiseFreqHz: 1750,
    noiseQ: 1.35,
    baseGain: 0.068,
    durMult: 0.76,
  },
  hat: {
    style: 'vinyl-brush',
    steps: [0.34, 0, 0.58, 0, 0.32, 0, 0.56, 0, 0.36, 0, 0.62, 0, 0.32, 0, 0.58, 0.22],
    layer1Steps: [0.4, 0.2, 0.64, 0.22, 0.38, 0.2, 0.62, 0.24, 0.42, 0.2, 0.68, 0.24, 0.38, 0.2, 0.64, 0.28],
    openFreqHz: 7200,
    closedFreqHz: 8800,
    baseGain: 0.028,
    crashOnSection: true,
  },
  bass: {
    style: 'jazz-upright',
    steps: [
      b(0, { durSteps: 5.5, vel: 0.94 }),
      null,
      null,
      null,
      null,
      null,
      null,
      b(0, { durSteps: 2.2, vel: 0.72 }),
      null,
      null,
      b(0, { durSteps: 3.4, vel: 0.88 }),
      null,
      null,
      null,
      b(7, { durSteps: 1.8, vel: 0.72, slideToSemi: 0 }),
      null,
    ],
    baseGain: 0.098,
    filterStartHz: 520,
    filterEndHz: 210,
    filterQ: 1.0,
    accentFilterHz: 680,
    sidechainBeats: true,
    subGain: 0.082,
  },
  pad: {
    style: 'rhodes-warm',
    triggerSteps: [0],
    durSteps: 15.0,
    attackSteps: 1.2,
    baseGain: 0.052,
    filterStartHz: 1180,
    filterEndHz: 560,
    detuneCents: 6,
  },
  arp: {
    style: 'rhodes-keys',
    pattern: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, -1, 2, -1, 1, -1, -1],
    baseGain: 0.036,
    durMult: 2.2,
    filterStartHz: 1950,
    filterEndHz: 620,
    filterQ: 1.0,
    echoMix: 0,
    echoOnEvenBeats: false,
  },
  lead: {
    style: 'noir-flute',
    notes: delveChorusLead,
    baseGain: 0.046,
    filterStartHz: 1850,
    filterEndHz: 860,
    detuneCents: 4,
    echoMix: 0,
  },
  arrangement: {
    counterStyle: 'soft-strings',
    counterBaseGain: 0.034,
    delaySteps: 3,
    delayFeedback: 0.28,
    ambienceKind: 'rain-vinyl',
    ambienceGain: 0.014,
    sequence: ['intro', 'verseA', 'verseB', 'chorus', 'bridge', 'chorusLift', 'outro'],
    sections: {
      intro: {
        id: 'intro',
        label: '雨夜序幕',
        barRoots: delveIntroRoots,
        barChords: delveIntroChords,
        barArps: delveIntroArps,
        arpPattern: [0, -1, -1, -1, 1, -1, -1, -1, 2, -1, -1, 3, -1, -1, -1, -1],
        drumVariant: 'off',
        kickScale: 0,
        snareScale: 0,
        hatScale: 0.35,
        bassScale: 0.55,
        padScale: 0.92,
        arpScale: 0.88,
        leadScale: 0,
        counterScale: 0,
        filterOpen: 0.78,
        delaySend: 0.45,
      },
      verseA: {
        id: 'verseA',
        label: '潜行主歌',
        barRoots: delveVerseRoots,
        barChords: delveVerseChords,
        barArps: delveVerseArps,
        leadNotes: delveVerseALead,
        drumVariant: 'groove',
        kickScale: 0.88,
        snareScale: 0.82,
        hatScale: 0.85,
        bassScale: 0.92,
        padScale: 0.88,
        arpScale: 0.78,
        leadScale: 0.92,
        counterScale: 0,
        filterOpen: 0.95,
        delaySend: 0.32,
      },
      verseB: {
        id: 'verseB',
        label: '暗影升温',
        barRoots: delveVerseRoots,
        barChords: delveVerseChords,
        barArps: delveVerseArps,
        leadNotes: delveVerseBLead,
        counterNotes: delveChorusCounter,
        arpPattern: [0, -1, 1, -1, -1, 2, -1, 3, 0, -1, -1, 2, -1, 3, -1, -1],
        drumVariant: 'full',
        kickScale: 0.96,
        snareScale: 0.92,
        hatScale: 0.98,
        bassScale: 0.98,
        padScale: 0.94,
        arpScale: 0.88,
        leadScale: 0.98,
        counterScale: 0.45,
        filterOpen: 1.05,
        riserOnEnd: true,
        delaySend: 0.36,
      },
      chorus: {
        id: 'chorus',
        label: '霓虹微雨副歌',
        barRoots: delveChorusRoots,
        barChords: delveChorusChords,
        barArps: delveChorusArps,
        leadNotes: delveChorusLead,
        counterNotes: delveChorusCounter,
        drumVariant: 'full',
        kickScale: 1.04,
        snareScale: 1.0,
        hatScale: 1.05,
        bassScale: 1.04,
        padScale: 1.05,
        arpScale: 0.92,
        leadScale: 1.06,
        counterScale: 0.92,
        filterOpen: 1.14,
        crashOnStart: true,
        delaySend: 0.42,
      },
      bridge: {
        id: 'bridge',
        label: '秘库独白间奏',
        barRoots: delveBridgeRoots,
        barChords: delveBridgeChords,
        barArps: delveBridgeArps,
        leadNotes: delveBridgeLead,
        arpPattern: [0, -1, -1, 2, -1, -1, 3, -1, -1, 1, -1, -1, 2, -1, -1, -1],
        drumVariant: 'half',
        kickScale: 0.62,
        snareScale: 0.5,
        hatScale: 0.55,
        bassScale: 0.78,
        padScale: 1.02,
        arpScale: 0.94,
        leadScale: 0.96,
        counterScale: 0,
        filterOpen: 0.85,
        riserOnEnd: true,
        delaySend: 0.55,
      },
      chorusLift: {
        id: 'chorusLift',
        label: '雨夜绽放高潮',
        barRoots: delveChorusRoots,
        barChords: delveChorusChords,
        barArps: delveChorusArps,
        leadNotes: delveChorusLiftLead,
        counterNotes: delveChorusCounter,
        drumVariant: 'full',
        kickScale: 1.08,
        snareScale: 1.05,
        hatScale: 1.1,
        bassScale: 1.08,
        padScale: 1.1,
        arpScale: 0.96,
        leadScale: 1.12,
        counterScale: 1.05,
        filterOpen: 1.22,
        crashOnStart: true,
        delaySend: 0.46,
      },
      outro: {
        id: 'outro',
        label: '归寂尾声',
        barRoots: delveIntroRoots,
        barChords: delveIntroChords,
        barArps: delveIntroArps,
        leadNotes: delveOutroLead,
        arpPattern: [0, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, -1, 1, -1, -1, -1],
        drumVariant: 'minimal',
        kickScale: 0.45,
        snareScale: 0,
        hatScale: 0.4,
        bassScale: 0.65,
        padScale: 0.9,
        arpScale: 0.84,
        leadScale: 0.82,
        counterScale: 0,
        filterOpen: 0.76,
        delaySend: 0.5,
      },
    },
  },
};

/* ============================================================================
 * 2. TOWER ASCENSION — 《云巅灼塔 · Ember Ascension》
 *    128 BPM · A Minor · 72 Bars (9 Sections) · 2:15
 *    星尘电影配乐 × 史诗电子攀升（软毡钢琴 + 宽声场弓弦 + 铜管副歌 + 星尘铃音）
 * ============================================================================ */

const TOWER_ASCENSION_META: MusicTrackMeta = {
  id: 'tower-ascension',
  name: '云巅灼塔',
  subtitle: '星尘电影电子攀升',
  bpm: 128,
  keyLabel: 'A Minor',
  rootMidi: 57,
  scaleIntervals: [0, 2, 3, 5, 7, 10],
  accentHex: '#fb923c',
  isFullAlbum: true,
  durationSec: 135,
  styleTag: '星尘电影',
};

const towerIntroRoots: readonly [number, number, number, number, number, number, number, number] = [
  45, 41, 36, 43, 45, 41, 38, 40,
];
const towerIntroChords: TrackSectionDef['barChords'] = [
  [57, 60, 64, 67, 71], // Am9
  [53, 57, 60, 64], // Fmaj7
  [48, 55, 60, 64], // C
  [55, 60, 62, 67], // Gsus4
  [57, 60, 64, 67], // Am7
  [53, 57, 60, 64], // Fmaj7
  [50, 57, 60, 64], // Dm9
  [52, 57, 59, 64], // Esus4
];
const towerIntroArps: TrackSectionDef['barArps'] = [
  [69, 72, 76, 79], // A4 C5 E5 G5
  [65, 69, 72, 76], // F4 A4 C5 E5
  [64, 67, 72, 76], // E4 G4 C5 E5
  [62, 67, 72, 74], // D4 G4 C5 D5
  [69, 72, 76, 81], // A4 C5 E5 A5
  [65, 69, 72, 79], // F4 A4 C5 G5
  [62, 65, 69, 76], // D4 F4 A4 E5
  [64, 69, 71, 76], // E4 A4 B4 E5
];

const towerPreRoots: readonly [number, number, number, number, number, number, number, number] = [
  41, 43, 45, 36, 41, 38, 40, 40,
];
const towerPreChords: TrackSectionDef['barChords'] = [
  [53, 57, 60, 64], // Fmaj7
  [55, 59, 62, 67], // G
  [57, 60, 64, 69], // Am
  [48, 55, 60, 64], // C
  [53, 57, 60, 65], // F
  [50, 57, 60, 65], // Dm7
  [52, 57, 59, 64], // Esus4
  [52, 56, 59, 64], // E (dramatic dominant pull!)
];
const towerPreArps: TrackSectionDef['barArps'] = [
  [65, 69, 72, 77],
  [67, 71, 74, 79],
  [69, 72, 76, 81],
  [67, 72, 76, 79],
  [65, 69, 72, 77],
  [65, 69, 74, 77],
  [64, 69, 71, 76],
  [64, 68, 71, 76],
];

const towerChorusRoots: readonly [number, number, number, number, number, number, number, number] = [
  41, 43, 45, 40, 41, 43, 36, 43,
];
const towerChorusChords: TrackSectionDef['barChords'] = [
  [53, 57, 60, 65], // F
  [55, 59, 62, 67], // G
  [57, 60, 64, 69], // Am
  [52, 55, 59, 64], // Em
  [53, 57, 60, 65], // F
  [55, 59, 62, 67], // G
  [48, 55, 60, 64], // C
  [55, 59, 62, 67], // G
];
const towerChorusArps: TrackSectionDef['barArps'] = [
  [65, 69, 72, 77],
  [67, 71, 74, 79],
  [69, 72, 76, 81],
  [67, 71, 76, 79],
  [65, 69, 72, 77],
  [67, 71, 74, 79],
  [67, 72, 76, 84],
  [67, 71, 74, 79],
];

const towerBridgeRoots: readonly [number, number, number, number, number, number, number, number] = [
  38, 45, 41, 36, 38, 41, 43, 40,
];
const towerBridgeChords: TrackSectionDef['barChords'] = [
  [50, 57, 60, 64], // Dm9
  [57, 60, 64, 67], // Am7
  [53, 57, 60, 64], // Fmaj7
  [48, 55, 60, 64], // C
  [50, 57, 60, 64], // Dm9
  [53, 57, 60, 64], // Fmaj7
  [55, 60, 62, 67], // Gsus4
  [52, 56, 59, 64], // E
];
const towerBridgeArps: TrackSectionDef['barArps'] = [
  [65, 69, 74, 76],
  [64, 69, 72, 76],
  [65, 69, 72, 76],
  [64, 67, 72, 79],
  [65, 69, 74, 76],
  [65, 69, 72, 79],
  [67, 72, 74, 79],
  [64, 68, 71, 76],
];

const towerVerseLead: Record<number, MelodyNoteTuple> = {
  0: [76, 6, 0.86], // E5
  8: [72, 4, 0.82], // C5
  12: [74, 4, 0.84], // D5
  16: [76, 8, 0.88], // E5
  24: [72, 6, 0.82], // C5
  32: [79, 6, 0.9], // G5
  40: [76, 4, 0.86], // E5
  44: [74, 4, 0.84], // D5
  48: [74, 8, 0.86], // D5
  64: [81, 6, 0.94], // A5
  72: [79, 4, 0.88], // G5
  76: [76, 4, 0.86], // E5
  80: [77, 6, 0.9], // F5
  88: [76, 4, 0.86], // E5
  92: [72, 4, 0.84], // C5
  96: [74, 6, 0.9], // D5
  104: [76, 4, 0.88], // E5
  112: [76, 10, 0.9], // E5
};

const towerPreLead: Record<number, MelodyNoteTuple> = {
  0: [77, 4, 0.9],
  4: [76, 4, 0.88],
  8: [72, 6, 0.86],
  16: [79, 4, 0.92],
  20: [76, 4, 0.9],
  24: [74, 6, 0.88],
  32: [81, 6, 0.96],
  40: [79, 6, 0.94],
  48: [84, 8, 0.98],
  64: [81, 4, 0.94],
  68: [79, 4, 0.92],
  72: [77, 6, 0.9],
  80: [77, 4, 0.92],
  84: [79, 4, 0.94],
  88: [81, 6, 0.96],
  96: [83, 6, 0.98],
  104: [81, 6, 0.96],
  112: [83, 12, 1.0],
};

const towerChorusLead: Record<number, MelodyNoteTuple> = {
  0: [81, 5, 0.98], // A5
  6: [79, 3, 0.92], // G5
  10: [76, 6, 0.94], // E5
  16: [79, 5, 0.96], // G5
  22: [76, 3, 0.9], // E5
  26: [74, 6, 0.92], // D5
  32: [76, 4, 0.96], // E5
  36: [79, 4, 0.98], // G5
  40: [81, 6, 1.0], // A5
  48: [79, 6, 0.96], // G5
  56: [76, 6, 0.92], // E5
  64: [81, 5, 1.0], // A5
  70: [84, 3, 0.98], // C6
  74: [83, 6, 0.96], // B5
  80: [79, 5, 0.96], // G5
  86: [81, 3, 0.94], // A5
  90: [79, 6, 0.94], // G5
  96: [84, 6, 1.0], // C6
  104: [83, 6, 0.98], // B5
  112: [79, 8, 0.96], // G5
  122: [81, 5, 0.94], // A5
};

const towerChorusBell: Record<number, MelodyNoteTuple> = {
  0: [84, 6, 0.72], // C6
  16: [83, 6, 0.72], // B5
  32: [88, 8, 0.78], // E6
  48: [83, 8, 0.72], // B5
  64: [84, 6, 0.76], // C6
  80: [86, 6, 0.76], // D6
  96: [88, 8, 0.82], // E6
  112: [86, 8, 0.76], // D6
};

const towerBridgeLead: Record<number, MelodyNoteTuple> = {
  0: [74, 8, 0.82],
  10: [76, 6, 0.84],
  16: [72, 10, 0.8],
  32: [76, 8, 0.84],
  42: [79, 6, 0.86],
  48: [76, 10, 0.82],
  64: [77, 8, 0.86],
  74: [76, 6, 0.84],
  80: [72, 8, 0.82],
  96: [74, 8, 0.86],
  106: [76, 6, 0.88],
  112: [79, 6, 0.9],
  120: [80, 6, 0.92], // G#5 over E chord!
};

const towerSummitLead: Record<number, MelodyNoteTuple> = {
  0: [88, 5, 1.0], // E6 soaring!
  6: [86, 3, 0.96], // D6
  10: [84, 6, 0.96], // C6
  16: [86, 5, 0.98], // D6
  22: [83, 3, 0.94], // B5
  26: [79, 6, 0.94], // G5
  32: [81, 4, 0.98], // A5
  36: [84, 4, 1.0], // C6
  40: [88, 6, 1.0], // E6
  48: [86, 6, 0.98], // D6
  56: [83, 6, 0.94], // B5
  64: [84, 5, 1.0], // C6
  70: [86, 3, 0.98], // D6
  74: [88, 6, 1.0], // E6
  80: [86, 5, 0.98], // D6
  86: [83, 3, 0.96], // B5
  90: [79, 6, 0.94], // G5
  96: [84, 6, 1.0], // C6
  104: [86, 6, 0.98], // D6
  112: [88, 12, 1.0], // E6 triumph hold!
};

const towerOutroLead: Record<number, MelodyNoteTuple> = {
  0: [81, 8, 0.78],
  16: [79, 8, 0.74],
  32: [76, 10, 0.74],
  48: [74, 10, 0.7],
  64: [76, 8, 0.72],
  80: [72, 10, 0.68],
  96: [74, 10, 0.66],
  112: [76, 14, 0.64],
};

const TOWER_ASCENSION_SCORE: MusicTrackScore = {
  meta: TOWER_ASCENSION_META,
  barRoots: towerChorusRoots,
  barChords: towerChorusChords,
  barArps: towerChorusArps,
  kick: {
    style: 'cinema-taiko',
    steps: [1.04, 0, 0, 0, 0, 0, 0.72, 0, 0.98, 0, 0, 0, 0, 0, 0.66, 0],
    layer1Steps: [1.06, 0, 0, 0, 0.88, 0, 0.74, 0, 1.02, 0, 0, 0, 0.88, 0, 0.7, 0],
    layer2Steps: [1.1, 0, 0, 0, 0.96, 0, 0.78, 0, 1.06, 0, 0.56, 0, 0.96, 0, 0.74, 0],
    turnaroundBars: [3, 7],
    turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.92, 0, 0.84, 0],
    startHz: 132,
    endHz: 42,
    pitchDurMult: 0.48,
    ampDurMult: 1.02,
    baseGain: 0.185,
    clickHz: 330,
    clickGain: 0.04,
  },
  snare: {
    style: 'cinema-tom',
    steps: [0, 0, 0, 0, 0.92, 0, 0, 0, 0, 0, 0, 0, 0.94, 0, 0, 0],
    layer1Steps: [0, 0, 0, 0, 0.94, 0, 0, 0.28, 0, 0, 0, 0, 0.96, 0, 0, 0.34],
    fillBars: [3, 7],
    fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.94, 0, 0.62, 0.78],
    bodyStartHz: 196,
    bodyEndHz: 112,
    noiseFreqHz: 1680,
    noiseQ: 1.05,
    baseGain: 0.098,
    durMult: 1.02,
  },
  hat: {
    style: 'silk-shaker',
    steps: [0.36, 0, 0.68, 0, 0.36, 0, 0.68, 0, 0.36, 0, 0.72, 0, 0.36, 0, 0.68, 0.26],
    layer1Steps: [0.44, 0.24, 0.76, 0.24, 0.44, 0.24, 0.76, 0.24, 0.44, 0.24, 0.8, 0.24, 0.44, 0.24, 0.76, 0.32],
    openFreqHz: 8400,
    closedFreqHz: 10200,
    baseGain: 0.032,
    crashOnSection: true,
  },
  bass: {
    style: 'cinema-cello',
    steps: [
      b(0, { accent: true, durSteps: 3.6, vel: 0.94 }),
      null,
      null,
      null,
      b(0, { durSteps: 3.4, vel: 0.84 }),
      null,
      null,
      null,
      b(0, { accent: true, durSteps: 3.6, vel: 0.92 }),
      null,
      null,
      null,
      b(7, { durSteps: 1.8, vel: 0.8 }),
      null,
      b(12, { durSteps: 1.6, vel: 0.82 }),
      null,
    ],
    baseGain: 0.098,
    filterStartHz: 780,
    filterEndHz: 240,
    filterQ: 1.3,
    accentFilterHz: 1020,
    sidechainBeats: true,
    subGain: 0.08,
  },
  pad: {
    style: 'cinema-strings',
    triggerSteps: [0],
    durSteps: 15.0,
    attackSteps: 2.2,
    baseGain: 0.05,
    filterStartHz: 1240,
    filterEndHz: 620,
    detuneCents: 8,
  },
  arp: {
    style: 'felt-piano',
    pattern: [0, -1, 1, -1, 2, -1, 3, -1, 2, -1, 1, -1, 3, -1, 2, -1],
    baseGain: 0.036,
    durMult: 1.95,
    filterStartHz: 1950,
    filterEndHz: 680,
    filterQ: 1.0,
    echoMix: 0,
    echoOnEvenBeats: false,
  },
  lead: {
    style: 'felt-melody',
    notes: towerChorusLead,
    baseGain: 0.048,
    filterStartHz: 2050,
    filterEndHz: 940,
    detuneCents: 5,
    echoMix: 0,
  },
  arrangement: {
    counterStyle: 'bell-chime',
    counterBaseGain: 0.03,
    delaySteps: 3,
    delayFeedback: 0.3,
    ambienceKind: 'starlight-air',
    ambienceGain: 0.011,
    sequence: [
      'intro',
      'verseA',
      'preChorus',
      'chorus1',
      'bridge',
      'verseAscend',
      'chorus2',
      'summitClimax',
      'outro',
    ],
    sections: {
      intro: {
        id: 'intro',
        label: '星尘序幕',
        barRoots: towerIntroRoots,
        barChords: towerIntroChords,
        barArps: towerIntroArps,
        counterNotes: towerChorusBell,
        arpPattern: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, -1, 2, -1, -1, 1, -1],
        drumVariant: 'off',
        kickScale: 0,
        snareScale: 0,
        hatScale: 0,
        bassScale: 0.52,
        padScale: 0.9,
        arpScale: 0.94,
        leadScale: 0,
        counterScale: 0.55,
        filterOpen: 0.78,
        delaySend: 0.52,
      },
      verseA: {
        id: 'verseA',
        label: '竖井起攀',
        barRoots: towerIntroRoots,
        barChords: towerIntroChords,
        barArps: towerIntroArps,
        leadNotes: towerVerseLead,
        drumVariant: 'groove',
        kickScale: 0.85,
        snareScale: 0.72,
        hatScale: 0.78,
        bassScale: 0.88,
        padScale: 0.9,
        arpScale: 0.88,
        leadScale: 0.92,
        counterScale: 0,
        filterOpen: 0.94,
        delaySend: 0.38,
      },
      preChorus: {
        id: 'preChorus',
        label: '热浪推升',
        barRoots: towerPreRoots,
        barChords: towerPreChords,
        barArps: towerPreArps,
        leadNotes: towerPreLead,
        drumVariant: 'build',
        kickScale: 0.96,
        snareScale: 0.94,
        hatScale: 0.96,
        bassScale: 1.0,
        padScale: 0.98,
        arpScale: 0.94,
        leadScale: 0.98,
        counterScale: 0,
        filterOpen: 1.08,
        riserOnEnd: true,
        taikoAccent: true,
        delaySend: 0.36,
      },
      chorus1: {
        id: 'chorus1',
        label: '灼塔跃空副歌',
        barRoots: towerChorusRoots,
        barChords: towerChorusChords,
        barArps: towerChorusArps,
        leadNotes: towerChorusLead,
        counterNotes: towerChorusBell,
        drumVariant: 'full',
        kickScale: 1.05,
        snareScale: 1.02,
        hatScale: 1.05,
        bassScale: 1.06,
        padScale: 1.12,
        arpScale: 0.92,
        leadScale: 1.08,
        counterScale: 0.92,
        filterOpen: 1.18,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.44,
      },
      bridge: {
        id: 'bridge',
        label: '失重云海间奏',
        barRoots: towerBridgeRoots,
        barChords: towerBridgeChords,
        barArps: towerBridgeArps,
        leadNotes: towerBridgeLead,
        counterNotes: towerChorusBell,
        arpPattern: [0, -1, -1, -1, 1, -1, 2, -1, 3, -1, -1, -1, 2, -1, 1, -1],
        drumVariant: 'off',
        kickScale: 0,
        snareScale: 0,
        hatScale: 0.25,
        bassScale: 0.58,
        padScale: 1.04,
        arpScale: 0.96,
        leadScale: 0.95,
        counterScale: 0.72,
        filterOpen: 0.84,
        riserOnEnd: true,
        delaySend: 0.58,
      },
      verseAscend: {
        id: 'verseAscend',
        label: '逆风冲刺',
        barRoots: towerPreRoots,
        barChords: towerPreChords,
        barArps: towerPreArps,
        leadNotes: towerPreLead,
        drumVariant: 'build',
        kickScale: 1.02,
        snareScale: 0.98,
        hatScale: 1.04,
        bassScale: 1.04,
        padScale: 1.02,
        arpScale: 0.96,
        leadScale: 1.02,
        counterScale: 0,
        filterOpen: 1.12,
        crashOnStart: true,
        riserOnEnd: true,
        taikoAccent: true,
        delaySend: 0.38,
      },
      chorus2: {
        id: 'chorus2',
        label: '云巅全速副歌',
        barRoots: towerChorusRoots,
        barChords: towerChorusChords,
        barArps: towerChorusArps,
        leadNotes: towerChorusLead,
        counterNotes: towerChorusBell,
        drumVariant: 'full',
        kickScale: 1.08,
        snareScale: 1.04,
        hatScale: 1.08,
        bassScale: 1.08,
        padScale: 1.14,
        arpScale: 0.94,
        leadScale: 1.1,
        counterScale: 1.0,
        filterOpen: 1.2,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.44,
      },
      summitClimax: {
        id: 'summitClimax',
        label: '魔方穹顶高潮',
        barRoots: towerChorusRoots,
        barChords: towerChorusChords,
        barArps: towerChorusArps,
        leadNotes: towerSummitLead,
        counterNotes: towerChorusBell,
        drumVariant: 'full',
        kickScale: 1.12,
        snareScale: 1.08,
        hatScale: 1.12,
        bassScale: 1.12,
        padScale: 1.18,
        arpScale: 0.96,
        leadScale: 1.15,
        counterScale: 1.12,
        filterOpen: 1.28,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.48,
      },
      outro: {
        id: 'outro',
        label: '星海余韵尾声',
        barRoots: towerIntroRoots,
        barChords: towerIntroChords,
        barArps: towerIntroArps,
        leadNotes: towerOutroLead,
        counterNotes: towerChorusBell,
        arpPattern: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, -1, -1, 2, -1, -1, -1],
        drumVariant: 'minimal',
        kickScale: 0.4,
        snareScale: 0,
        hatScale: 0.3,
        bassScale: 0.62,
        padScale: 0.94,
        arpScale: 0.9,
        leadScale: 0.84,
        counterScale: 0.62,
        filterOpen: 0.8,
        delaySend: 0.56,
      },
    },
  },
};

/* ============================================================================
 * 3. ORBITAL DRIFT — 《星轨霓虹 · Orbital Neon Drift》
 *    118 BPM · E Minor · 64 Bars (8 Sections) · 2:10
 *    复古合成波 / Dreamwave 霓虹律动（80s 八度贝斯 + 立体声 Juno + 乒乓琶音 + 怀旧主旋律）
 * ============================================================================ */

const ORBITAL_DRIFT_META: MusicTrackMeta = {
  id: 'orbital-drift',
  name: '星轨霓虹',
  subtitle: '80s 复古梦境合成波',
  bpm: 118,
  keyLabel: 'E Minor',
  rootMidi: 64,
  scaleIntervals: [0, 2, 3, 5, 7, 10],
  accentHex: '#e879f9',
  isFullAlbum: true,
  durationSec: 130,
  styleTag: '复古合成波',
};

const orbitalVerseRoots: readonly [number, number, number, number, number, number, number, number] = [
  40, 36, 43, 38, 40, 36, 45, 47,
];
const orbitalVerseChords: TrackSectionDef['barChords'] = [
  [52, 55, 59, 62], // Em7
  [48, 52, 55, 59], // Cmaj7
  [55, 59, 62, 67], // G
  [50, 54, 57, 64], // Dadd9
  [52, 55, 59, 62], // Em7
  [48, 52, 55, 59], // Cmaj7
  [57, 60, 64, 67], // Am7
  [59, 63, 66, 71], // B (lush 80s dramatic V!)
];
const orbitalVerseArps: TrackSectionDef['barArps'] = [
  [64, 67, 71, 74], // E4 G4 B4 D5
  [60, 64, 67, 71], // C4 E4 G4 B4
  [62, 67, 71, 74], // D4 G4 B4 D5
  [62, 66, 69, 74], // D4 F#4 A4 D5
  [64, 67, 71, 76], // E4 G4 B4 E5
  [64, 67, 72, 76], // E4 G4 C5 E5
  [64, 67, 69, 72], // E4 G4 A4 C5
  [63, 66, 71, 75], // D#4 F#4 B4 D#5
];

const orbitalChorusRoots: readonly [number, number, number, number, number, number, number, number] = [
  36, 38, 40, 43, 36, 38, 35, 40,
];
const orbitalChorusChords: TrackSectionDef['barChords'] = [
  [48, 52, 55, 59], // Cmaj7
  [50, 54, 57, 62], // D
  [52, 55, 59, 64], // Em
  [55, 59, 62, 67], // G
  [48, 52, 55, 60], // C
  [50, 54, 57, 62], // D
  [47, 50, 54, 59], // Bm
  [52, 55, 59, 64], // Em
];
const orbitalChorusArps: TrackSectionDef['barArps'] = [
  [64, 67, 72, 76],
  [66, 69, 74, 78],
  [67, 71, 76, 79],
  [67, 71, 74, 79],
  [64, 67, 72, 76],
  [66, 69, 74, 78],
  [66, 71, 74, 78],
  [67, 71, 76, 79],
];

const orbitalBridgeRoots: readonly [number, number, number, number, number, number, number, number] = [
  45, 40, 36, 43, 45, 36, 38, 47,
];
const orbitalBridgeChords: TrackSectionDef['barChords'] = [
  [57, 60, 64, 67], // Am7
  [52, 55, 59, 62], // Em7
  [48, 52, 55, 59], // Cmaj7
  [55, 59, 62, 67], // G
  [57, 60, 64, 67], // Am7
  [48, 52, 55, 59], // Cmaj7
  [50, 55, 57, 62], // Dsus4
  [59, 63, 66, 71], // B
];
const orbitalBridgeArps: TrackSectionDef['barArps'] = [
  [64, 69, 72, 76],
  [64, 67, 71, 74],
  [64, 67, 71, 76],
  [67, 71, 74, 79],
  [64, 69, 72, 76],
  [64, 67, 72, 76],
  [62, 67, 69, 74],
  [66, 71, 75, 78],
];

const orbitalVerseLead: Record<number, MelodyNoteTuple> = {
  0: [76, 4, 0.9], // E5
  4: [79, 4, 0.94], // G5
  8: [78, 3, 0.88], // F#5
  11: [76, 5, 0.88], // E5
  16: [72, 4, 0.88], // C5
  20: [76, 4, 0.92], // E5
  24: [74, 6, 0.88], // D5
  32: [79, 4, 0.94], // G5
  36: [83, 4, 0.98], // B5
  40: [81, 3, 0.92], // A5
  43: [79, 5, 0.9], // G5
  48: [78, 6, 0.92], // F#5
  56: [74, 6, 0.86], // D5
  64: [76, 4, 0.92], // E5
  68: [79, 4, 0.96], // G5
  72: [83, 6, 0.98], // B5
  80: [84, 4, 0.96], // C6
  84: [83, 4, 0.94], // B5
  88: [79, 6, 0.92], // G5
  96: [81, 4, 0.94], // A5
  100: [79, 4, 0.9], // G5
  104: [76, 6, 0.88], // E5
  112: [78, 6, 0.92], // F#5
  120: [75, 6, 0.9], // D#5
};

const orbitalChorusLead: Record<number, MelodyNoteTuple> = {
  0: [84, 5, 0.98], // C6
  6: [83, 3, 0.94], // B5
  10: [79, 6, 0.92], // G5
  16: [81, 5, 0.96], // A5
  22: [78, 3, 0.92], // F#5
  26: [74, 6, 0.9], // D5
  32: [76, 4, 0.96], // E5
  36: [79, 4, 0.98], // G5
  40: [83, 6, 1.0], // B5
  48: [83, 4, 0.98], // B5
  52: [86, 4, 1.0], // D6
  56: [83, 6, 0.96], // B5
  64: [84, 5, 0.98], // C6
  70: [83, 3, 0.94], // B5
  74: [79, 6, 0.94], // G5
  80: [81, 5, 0.96], // A5
  86: [83, 3, 0.96], // B5
  90: [81, 6, 0.94], // A5
  96: [78, 4, 0.94], // F#5
  100: [81, 4, 0.96], // A5
  104: [83, 6, 0.98], // B5
  112: [79, 6, 0.96], // G5
  120: [76, 6, 0.94], // E5
};

const orbitalChorusCounter: Record<number, MelodyNoteTuple> = {
  0: [76, 8, 0.72],
  8: [79, 6, 0.74],
  16: [78, 8, 0.72],
  24: [81, 6, 0.74],
  32: [79, 8, 0.76],
  40: [76, 6, 0.72],
  48: [79, 8, 0.76],
  56: [83, 6, 0.78],
  64: [76, 8, 0.74],
  72: [84, 6, 0.78],
  80: [78, 8, 0.74],
  88: [86, 6, 0.8],
  96: [83, 8, 0.76],
  104: [78, 6, 0.74],
  112: [83, 12, 0.78],
};

const orbitalBridgeLead: Record<number, MelodyNoteTuple> = {
  0: [81, 6, 0.86],
  8: [79, 6, 0.84],
  16: [76, 8, 0.84],
  26: [79, 5, 0.82],
  32: [83, 6, 0.88],
  40: [79, 6, 0.84],
  48: [74, 10, 0.82],
  64: [81, 6, 0.88],
  72: [84, 6, 0.92],
  80: [83, 8, 0.9],
  96: [81, 6, 0.9],
  104: [78, 6, 0.88],
  112: [79, 6, 0.9],
  120: [83, 6, 0.94],
};

const orbitalClimaxLead: Record<number, MelodyNoteTuple> = {
  0: [88, 5, 1.0], // E6 neon horizon!
  6: [86, 3, 0.96], // D6
  10: [84, 6, 0.96], // C6
  16: [86, 5, 0.98], // D6
  22: [83, 3, 0.94], // B5
  26: [81, 6, 0.94], // A5
  32: [83, 4, 0.98], // B5
  36: [86, 4, 1.0], // D6
  40: [88, 6, 1.0], // E6
  48: [86, 4, 0.98], // D6
  52: [83, 4, 0.96], // B5
  56: [79, 6, 0.94], // G5
  64: [84, 5, 1.0], // C6
  70: [83, 3, 0.96], // B5
  74: [84, 6, 0.98], // C6
  80: [86, 5, 1.0], // D6
  86: [83, 3, 0.96], // B5
  90: [81, 6, 0.94], // A5
  96: [83, 4, 0.96], // B5
  100: [86, 4, 0.98], // D6
  104: [88, 6, 1.0], // E6
  112: [86, 6, 0.96], // D6
  120: [83, 6, 0.94], // B5
};

const orbitalOutroLead: Record<number, MelodyNoteTuple> = {
  0: [79, 6, 0.82],
  8: [76, 6, 0.78],
  16: [78, 8, 0.78],
  32: [79, 8, 0.76],
  48: [76, 10, 0.74],
  64: [79, 8, 0.72],
  80: [78, 8, 0.7],
  96: [76, 12, 0.68],
  112: [71, 12, 0.62],
};

const ORBITAL_DRIFT_SCORE: MusicTrackScore = {
  meta: ORBITAL_DRIFT_META,
  barRoots: orbitalVerseRoots,
  barChords: orbitalVerseChords,
  barArps: orbitalVerseArps,
  kick: {
    style: 'dreamwave-punch',
    steps: [1.06, 0, 0, 0, 0.98, 0, 0, 0, 1.02, 0, 0, 0, 0.98, 0, 0, 0],
    turnaroundBars: [3, 7],
    turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.98, 0, 0.72, 0],
    startHz: 136,
    endHz: 44,
    pitchDurMult: 0.46,
    ampDurMult: 0.94,
    baseGain: 0.185,
    clickHz: 350,
    clickGain: 0.042,
  },
  snare: {
    style: 'dreamwave-gate',
    steps: [0, 0, 0, 0, 0.98, 0, 0, 0, 0, 0, 0, 0, 0.98, 0, 0, 0],
    fillBars: [3, 7],
    fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.98, 0, 0.58, 0.72],
    bodyStartHz: 190,
    bodyEndHz: 110,
    noiseFreqHz: 1580,
    noiseQ: 0.98,
    baseGain: 0.105,
    durMult: 1.08,
  },
  hat: {
    style: 'cyber-tick',
    steps: [0, 0.28, 0.78, 0.28, 0, 0.28, 0.78, 0.28, 0, 0.28, 0.82, 0.28, 0, 0.28, 0.78, 0.34],
    layer2Steps: [0.3, 0.34, 0.84, 0.34, 0.3, 0.34, 0.84, 0.34, 0.3, 0.34, 0.88, 0.34, 0.3, 0.34, 0.84, 0.4],
    openFreqHz: 8400,
    closedFreqHz: 10200,
    baseGain: 0.034,
    crashOnSection: true,
  },
  bass: {
    style: 'dreamwave-oct',
    steps: [
      b(0, { durSteps: 1.6, vel: 0.88 }),
      null,
      b(12, { accent: true, durSteps: 1.4 }),
      null,
      b(0, { durSteps: 1.6, vel: 0.88 }),
      null,
      b(12, { accent: true, durSteps: 1.4 }),
      null,
      b(0, { durSteps: 1.6, vel: 0.88 }),
      null,
      b(12, { accent: true, durSteps: 1.4 }),
      null,
      b(0, { durSteps: 1.4, vel: 0.88 }),
      null,
      b(12, { accent: true, durSteps: 0.95 }),
      b(7, { durSteps: 0.9, vel: 0.86 }),
    ],
    baseGain: 0.1,
    filterStartHz: 920,
    filterEndHz: 220,
    filterQ: 1.75,
    accentFilterHz: 1260,
    sidechainBeats: true,
    subGain: 0.078,
  },
  pad: {
    style: 'dreamwave-juno',
    triggerSteps: [0],
    durSteps: 14.8,
    attackSteps: 1.5,
    baseGain: 0.048,
    filterStartHz: 1180,
    filterEndHz: 560,
    detuneCents: 8,
  },
  arp: {
    style: 'dreamwave-arp',
    pattern: [0, -1, 2, -1, 1, -1, 3, -1, 0, -1, 2, 3, -1, 1, -1, -1],
    baseGain: 0.032,
    durMult: 1.25,
    filterStartHz: 2050,
    filterEndHz: 520,
    filterQ: 1.4,
    echoMix: 0,
    echoOnEvenBeats: false,
  },
  lead: {
    style: 'dreamwave-lead',
    notes: orbitalChorusLead,
    baseGain: 0.046,
    filterStartHz: 2100,
    filterEndHz: 960,
    detuneCents: 6,
    echoMix: 0,
  },
  arrangement: {
    counterStyle: 'synth-counter',
    counterBaseGain: 0.028,
    delaySteps: 3,
    delayFeedback: 0.32,
    ambienceKind: 'starlight-air',
    ambienceGain: 0.008,
    sequence: ['intro', 'verseA', 'preChorus', 'chorus1', 'bridge', 'verseB', 'chorusClimax', 'outro'],
    sections: {
      intro: {
        id: 'intro',
        label: '星环启航',
        barRoots: orbitalVerseRoots,
        barChords: orbitalVerseChords,
        barArps: orbitalVerseArps,
        drumVariant: 'minimal',
        kickScale: 0.55,
        snareScale: 0,
        hatScale: 0.52,
        bassScale: 0.85,
        padScale: 0.96,
        arpScale: 0.95,
        leadScale: 0,
        counterScale: 0,
        filterOpen: 0.82,
        riserOnEnd: true,
        delaySend: 0.52,
      },
      verseA: {
        id: 'verseA',
        label: '霓虹巡航',
        barRoots: orbitalVerseRoots,
        barChords: orbitalVerseChords,
        barArps: orbitalVerseArps,
        leadNotes: orbitalVerseLead,
        drumVariant: 'groove',
        kickScale: 0.96,
        snareScale: 0.92,
        hatScale: 0.92,
        bassScale: 0.96,
        padScale: 0.92,
        arpScale: 0.88,
        leadScale: 0.96,
        counterScale: 0,
        filterOpen: 1.0,
        crashOnStart: true,
        delaySend: 0.42,
      },
      preChorus: {
        id: 'preChorus',
        label: '轨道加速',
        barRoots: orbitalChorusRoots,
        barChords: orbitalChorusChords,
        barArps: orbitalChorusArps,
        leadNotes: orbitalVerseLead,
        counterNotes: orbitalChorusCounter,
        drumVariant: 'build',
        kickScale: 1.02,
        snareScale: 0.98,
        hatScale: 1.02,
        bassScale: 1.02,
        padScale: 0.98,
        arpScale: 0.96,
        leadScale: 0.98,
        counterScale: 0.58,
        filterOpen: 1.1,
        riserOnEnd: true,
        delaySend: 0.44,
      },
      chorus1: {
        id: 'chorus1',
        label: '光年地平线副歌',
        barRoots: orbitalChorusRoots,
        barChords: orbitalChorusChords,
        barArps: orbitalChorusArps,
        leadNotes: orbitalChorusLead,
        counterNotes: orbitalChorusCounter,
        drumVariant: 'full',
        kickScale: 1.06,
        snareScale: 1.04,
        hatScale: 1.06,
        bassScale: 1.06,
        padScale: 1.08,
        arpScale: 0.94,
        leadScale: 1.08,
        counterScale: 0.96,
        filterOpen: 1.2,
        crashOnStart: true,
        delaySend: 0.48,
      },
      bridge: {
        id: 'bridge',
        label: '星际漫游间奏',
        barRoots: orbitalBridgeRoots,
        barChords: orbitalBridgeChords,
        barArps: orbitalBridgeArps,
        leadNotes: orbitalBridgeLead,
        arpPattern: [0, -1, -1, 2, -1, -1, 3, -1, -1, 1, -1, -1, 2, -1, -1, -1],
        drumVariant: 'half',
        kickScale: 0.68,
        snareScale: 0.62,
        hatScale: 0.56,
        bassScale: 0.82,
        padScale: 1.06,
        arpScale: 0.94,
        leadScale: 0.96,
        counterScale: 0,
        filterOpen: 0.88,
        riserOnEnd: true,
        delaySend: 0.58,
      },
      verseB: {
        id: 'verseB',
        label: '超光速穿梭',
        barRoots: orbitalVerseRoots,
        barChords: orbitalVerseChords,
        barArps: orbitalVerseArps,
        leadNotes: orbitalVerseLead,
        counterNotes: orbitalChorusCounter,
        drumVariant: 'full',
        kickScale: 1.04,
        snareScale: 1.0,
        hatScale: 1.04,
        bassScale: 1.04,
        padScale: 0.98,
        arpScale: 0.94,
        leadScale: 1.02,
        counterScale: 0.7,
        filterOpen: 1.12,
        crashOnStart: true,
        riserOnEnd: true,
        delaySend: 0.44,
      },
      chorusClimax: {
        id: 'chorusClimax',
        label: '星轨巅峰高潮',
        barRoots: orbitalChorusRoots,
        barChords: orbitalChorusChords,
        barArps: orbitalChorusArps,
        leadNotes: orbitalClimaxLead,
        counterNotes: orbitalChorusCounter,
        drumVariant: 'full',
        kickScale: 1.1,
        snareScale: 1.08,
        hatScale: 1.12,
        bassScale: 1.1,
        padScale: 1.14,
        arpScale: 0.98,
        leadScale: 1.14,
        counterScale: 1.08,
        filterOpen: 1.26,
        crashOnStart: true,
        delaySend: 0.52,
      },
      outro: {
        id: 'outro',
        label: '霓虹消隐尾声',
        barRoots: orbitalChorusRoots,
        barChords: orbitalChorusChords,
        barArps: orbitalChorusArps,
        leadNotes: orbitalOutroLead,
        drumVariant: 'minimal',
        kickScale: 0.48,
        snareScale: 0,
        hatScale: 0.45,
        bassScale: 0.72,
        padScale: 0.92,
        arpScale: 0.88,
        leadScale: 0.84,
        counterScale: 0,
        filterOpen: 0.8,
        delaySend: 0.56,
      },
    },
  },
};

/* ============================================================================
 * 4. JADE BLADE — 《沧浪孤刃 · Jade Blade Protocol》
 *    112 BPM · D Minor (五声音阶羽调式 D-F-G-A-C) · 64 Bars (8 Sections) · 2:17
 *    东方轻国风 × 赛博器乐（古筝拨弦 + 竹笛滑音主旋律 + 中国大鼓与现代碎拍）
 * ============================================================================ */

const JADE_BLADE_META: MusicTrackMeta = {
  id: 'jade-blade',
  name: '沧浪孤刃',
  subtitle: '国风古筝竹笛赛博',
  bpm: 112,
  keyLabel: 'D Pentatonic',
  rootMidi: 62,
  scaleIntervals: [0, 3, 5, 7, 10],
  accentHex: '#34d399',
  isFullAlbum: true,
  durationSec: 137,
  styleTag: '东方国风',
};

// Open quintal / quartal Eastern voicings (zero muddy thirds, luminous ink-wash space!)
const jadeIntroRoots: readonly [number, number, number, number, number, number, number, number] = [
  38, 34, 36, 38, 38, 41, 36, 33,
];
const jadeIntroChords: TrackSectionDef['barChords'] = [
  [50, 57, 62, 64], // D5(add9)
  [46, 53, 60, 62], // Bb(add9)
  [48, 55, 60, 62], // C(add9)
  [50, 57, 62, 65], // Dm(open)
  [50, 57, 62, 64], // D5(add9)
  [53, 60, 65, 67], // F(add9)
  [48, 55, 60, 62], // C(add9)
  [45, 52, 57, 62], // Asus4
];
const jadeIntroArps: TrackSectionDef['barArps'] = [
  [62, 65, 69, 74], // D4 F4 A4 D5
  [62, 65, 69, 72], // D4 F4 A4 C5
  [60, 62, 67, 72], // C4 D4 G4 C5
  [62, 67, 69, 74], // D4 G4 A4 D5
  [62, 65, 69, 77], // D4 F4 A4 F5
  [65, 67, 72, 77], // F4 G4 C5 F5
  [60, 64, 67, 72], // C4 E4 G4 C5
  [62, 64, 69, 74], // D4 E4 A4 D5
];

const jadeChorusRoots: readonly [number, number, number, number, number, number, number, number] = [
  34, 36, 38, 41, 43, 36, 38, 33,
];
const jadeChorusChords: TrackSectionDef['barChords'] = [
  [46, 53, 58, 62], // Bb
  [48, 55, 60, 62], // C(add9)
  [50, 57, 62, 65], // Dm
  [53, 60, 65, 69], // F
  [55, 62, 65, 67], // Gm7(open)
  [48, 55, 60, 64], // C
  [50, 57, 62, 65], // Dm
  [45, 52, 57, 62], // Asus4
];
const jadeChorusArps: TrackSectionDef['barArps'] = [
  [62, 65, 69, 74],
  [60, 64, 67, 72],
  [62, 65, 69, 74],
  [65, 69, 72, 77],
  [62, 65, 67, 74],
  [60, 64, 67, 74],
  [62, 65, 69, 74],
  [62, 64, 69, 76],
];

const jadeBridgeRoots: readonly [number, number, number, number, number, number, number, number] = [
  43, 38, 34, 33, 43, 41, 36, 33,
];
const jadeBridgeChords: TrackSectionDef['barChords'] = [
  [55, 62, 65, 69], // Gm9
  [50, 57, 62, 64], // D5(add9)
  [46, 53, 60, 62], // Bb(add9)
  [45, 52, 57, 62], // Asus4
  [55, 62, 65, 69], // Gm9
  [53, 60, 65, 67], // F(add9)
  [48, 55, 60, 62], // C(add9)
  [45, 52, 57, 62], // Asus4
];
const jadeBridgeArps: TrackSectionDef['barArps'] = [
  [62, 65, 67, 74],
  [62, 65, 69, 74],
  [62, 65, 69, 72],
  [62, 64, 69, 74],
  [62, 67, 69, 74],
  [65, 67, 72, 77],
  [60, 62, 67, 72],
  [62, 64, 69, 76],
];

// Authentic expressive D-Yu pentatonic Dizi (bamboo flute) melodies!
const jadeVerseLead: Record<number, MelodyNoteTuple> = {
  0: [74, 5, 0.88], // D5
  6: [77, 3, 0.86], // F5
  10: [79, 5, 0.92], // G5
  16: [81, 6, 0.94], // A5
  24: [79, 4, 0.88], // G5
  28: [77, 4, 0.86], // F5
  32: [79, 5, 0.92], // G5
  38: [77, 3, 0.86], // F5
  42: [74, 6, 0.88], // D5
  48: [72, 6, 0.84], // C5
  56: [74, 6, 0.88], // D5
  64: [81, 5, 0.96], // A5
  70: [84, 3, 0.94], // C6
  74: [81, 5, 0.92], // A5
  80: [79, 4, 0.9], // G5
  84: [77, 4, 0.88], // F5
  88: [74, 6, 0.88], // D5
  96: [79, 5, 0.92], // G5
  102: [77, 3, 0.88], // F5
  106: [72, 5, 0.86], // C5
  112: [74, 10, 0.92], // D5
};

const jadeChorusLead: Record<number, MelodyNoteTuple> = {
  0: [81, 4, 0.98], // A5
  4: [84, 4, 1.0], // C6
  8: [86, 6, 1.0], // D6!
  16: [84, 4, 0.96], // C6
  20: [81, 4, 0.94], // A5
  24: [79, 6, 0.94], // G5
  32: [81, 4, 0.98], // A5
  36: [79, 2, 0.92], // G5
  38: [77, 4, 0.92], // F5
  42: [74, 5, 0.9], // D5
  48: [77, 4, 0.94], // F5
  52: [79, 4, 0.96], // G5
  56: [81, 6, 0.98], // A5
  64: [86, 4, 1.0], // D6
  68: [84, 4, 0.98], // C6
  72: [81, 6, 0.96], // A5
  80: [79, 4, 0.94], // G5
  84: [81, 4, 0.96], // A5
  88: [79, 6, 0.94], // G5
  96: [77, 4, 0.94], // F5
  100: [74, 4, 0.92], // D5
  104: [72, 6, 0.9], // C5
  112: [74, 6, 0.96], // D5
  120: [76, 6, 0.94], // E5 (poignant leading lift -> A/D)
};

const jadeGuzhengCounter: Record<number, MelodyNoteTuple> = {
  0: [74, 4, 0.78],
  4: [77, 4, 0.76],
  12: [81, 4, 0.8],
  16: [79, 4, 0.76],
  22: [74, 4, 0.74],
  28: [72, 4, 0.74],
  32: [74, 4, 0.78],
  38: [81, 4, 0.8],
  44: [86, 4, 0.84],
  48: [84, 4, 0.8],
  54: [81, 4, 0.78],
  60: [79, 4, 0.76],
  64: [79, 4, 0.8],
  70: [81, 4, 0.82],
  76: [86, 4, 0.84],
  80: [84, 4, 0.8],
  86: [79, 4, 0.78],
  92: [77, 4, 0.76],
  96: [74, 4, 0.8],
  102: [77, 4, 0.8],
  108: [81, 4, 0.82],
  112: [86, 8, 0.86],
};

const jadeBridgeLead: Record<number, MelodyNoteTuple> = {
  0: [79, 8, 0.84],
  10: [77, 6, 0.8],
  16: [74, 10, 0.82],
  32: [77, 6, 0.84],
  40: [74, 6, 0.8],
  48: [72, 10, 0.78],
  64: [74, 6, 0.84],
  72: [77, 6, 0.86],
  80: [81, 8, 0.9],
  96: [79, 6, 0.88],
  104: [77, 6, 0.86],
  112: [76, 8, 0.88],
  122: [81, 5, 0.92],
};

const jadeClimaxLead: Record<number, MelodyNoteTuple> = {
  0: [86, 4, 1.0], // D6!
  4: [89, 4, 1.0], // F6!
  8: [86, 4, 0.98], // D6
  12: [84, 4, 0.96], // C6
  16: [86, 6, 1.0], // D6
  24: [84, 4, 0.96], // C6
  28: [81, 4, 0.94], // A5
  32: [81, 4, 0.98], // A5
  36: [84, 4, 1.0], // C6
  40: [86, 6, 1.0], // D6
  48: [84, 4, 0.98], // C6
  52: [81, 4, 0.96], // A5
  56: [79, 6, 0.94], // G5
  64: [86, 4, 1.0], // D6
  68: [89, 4, 1.0], // F6
  72: [86, 6, 1.0], // D6
  80: [84, 4, 0.98], // C6
  84: [86, 4, 0.98], // D6
  88: [84, 6, 0.96], // C6
  96: [81, 4, 0.96], // A5
  100: [79, 4, 0.94], // G5
  104: [77, 6, 0.92], // F5
  112: [81, 6, 0.98], // A5
  120: [86, 6, 1.0], // D6
};

const jadeOutroLead: Record<number, MelodyNoteTuple> = {
  0: [81, 8, 0.8],
  10: [79, 6, 0.76],
  16: [77, 8, 0.76],
  32: [74, 10, 0.74],
  48: [72, 10, 0.7],
  64: [74, 8, 0.72],
  80: [77, 8, 0.7],
  96: [74, 10, 0.68],
  112: [69, 14, 0.62],
};

const JADE_BLADE_SCORE: MusicTrackScore = {
  meta: JADE_BLADE_META,
  barRoots: jadeIntroRoots,
  barChords: jadeIntroChords,
  barArps: jadeIntroArps,
  kick: {
    style: 'cinema-taiko',
    steps: [1.04, 0, 0, 0, 0, 0, 0.72, 0, 0, 0, 0.92, 0, 0, 0, 0, 0],
    layer1Steps: [1.06, 0, 0, 0, 0, 0, 0.76, 0, 0, 0, 0.96, 0, 0, 0, 0.56, 0],
    layer2Steps: [1.1, 0, 0, 0.44, 0, 0, 0.82, 0, 0.62, 0, 0.98, 0, 0, 0, 0.66, 0],
    turnaroundBars: [3, 7],
    turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.94, 0, 0, 0, 0.78, 0],
    startHz: 126,
    endHz: 42,
    pitchDurMult: 0.48,
    ampDurMult: 1.08,
    baseGain: 0.185,
    clickHz: 290,
    clickGain: 0.036,
  },
  snare: {
    style: 'guzheng-rim',
    steps: [0, 0, 0, 0, 0.9, 0, 0, 0, 0, 0, 0, 0, 0.92, 0, 0, 0],
    layer1Steps: [0, 0, 0, 0, 0.92, 0, 0, 0.3, 0, 0.28, 0, 0, 0.94, 0, 0, 0.34],
    fillBars: [3, 7],
    fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.94, 0, 0.6, 0.74],
    bodyStartHz: 235,
    bodyEndHz: 142,
    noiseFreqHz: 1900,
    noiseQ: 1.3,
    baseGain: 0.088,
    durMult: 0.86,
  },
  hat: {
    style: 'silk-shaker',
    steps: [0.44, 0, 0.66, 0, 0.44, 0, 0.66, 0, 0.44, 0, 0.72, 0, 0.44, 0, 0.68, 0],
    layer1Steps: [0.5, 0.24, 0.74, 0.24, 0.5, 0.24, 0.74, 0.24, 0.5, 0.24, 0.78, 0.24, 0.5, 0.24, 0.74, 0.3],
    openFreqHz: 8200,
    closedFreqHz: 9800,
    baseGain: 0.03,
    crashOnSection: true,
  },
  bass: {
    style: 'eastern-sub',
    steps: [
      b(0, { accent: true, durSteps: 5.2, vel: 0.96 }),
      null,
      null,
      null,
      null,
      null,
      b(7, { durSteps: 2.4, vel: 0.82 }),
      null,
      null,
      null,
      b(0, { accent: true, durSteps: 3.6, vel: 0.92 }),
      null,
      null,
      null,
      b(7, { durSteps: 1.8, vel: 0.78 }),
      null,
    ],
    baseGain: 0.098,
    filterStartHz: 680,
    filterEndHz: 220,
    filterQ: 1.25,
    accentFilterHz: 880,
    sidechainBeats: true,
    subGain: 0.084,
  },
  pad: {
    style: 'ink-pad',
    triggerSteps: [0],
    durSteps: 15.0,
    attackSteps: 2.0,
    baseGain: 0.046,
    filterStartHz: 1120,
    filterEndHz: 520,
    detuneCents: 6,
  },
  arp: {
    style: 'guzheng-pluck',
    pattern: [0, -1, 1, 2, -1, 3, -1, 2, 0, -1, 2, 3, -1, 1, -1, -1],
    baseGain: 0.038,
    durMult: 1.8,
    filterStartHz: 2150,
    filterEndHz: 620,
    filterQ: 1.2,
    echoMix: 0,
    echoOnEvenBeats: false,
  },
  lead: {
    style: 'dizi-flute',
    notes: jadeChorusLead,
    baseGain: 0.048,
    filterStartHz: 2150,
    filterEndHz: 980,
    detuneCents: 4,
    echoMix: 0,
  },
  arrangement: {
    counterStyle: 'guzheng-harm',
    counterBaseGain: 0.032,
    delaySteps: 3,
    delayFeedback: 0.3,
    ambienceKind: 'bamboo-wind',
    ambienceGain: 0.011,
    sequence: ['intro', 'verseA', 'verseB', 'chorus1', 'bridge', 'build', 'chorusClimax', 'outro'],
    sections: {
      intro: {
        id: 'intro',
        label: '水墨抚筝序幕',
        barRoots: jadeIntroRoots,
        barChords: jadeIntroChords,
        barArps: jadeIntroArps,
        arpPattern: [0, -1, 1, -1, 2, -1, 3, -1, -1, 2, -1, 1, -1, -1, 0, -1],
        drumVariant: 'off',
        kickScale: 0,
        snareScale: 0,
        hatScale: 0,
        bassScale: 0.55,
        padScale: 0.88,
        arpScale: 1.0,
        leadScale: 0,
        counterScale: 0,
        filterOpen: 0.84,
        taikoAccent: true,
        delaySend: 0.56,
      },
      verseA: {
        id: 'verseA',
        label: '竹林孤笛主歌',
        barRoots: jadeIntroRoots,
        barChords: jadeIntroChords,
        barArps: jadeIntroArps,
        leadNotes: jadeVerseLead,
        drumVariant: 'groove',
        kickScale: 0.88,
        snareScale: 0.84,
        hatScale: 0.85,
        bassScale: 0.92,
        padScale: 0.86,
        arpScale: 0.88,
        leadScale: 0.96,
        counterScale: 0,
        filterOpen: 0.96,
        delaySend: 0.44,
      },
      verseB: {
        id: 'verseB',
        label: '剑气渐起',
        barRoots: jadeIntroRoots,
        barChords: jadeIntroChords,
        barArps: jadeIntroArps,
        leadNotes: jadeVerseLead,
        counterNotes: jadeGuzhengCounter,
        drumVariant: 'build',
        kickScale: 0.98,
        snareScale: 0.94,
        hatScale: 0.98,
        bassScale: 1.0,
        padScale: 0.94,
        arpScale: 0.96,
        leadScale: 1.0,
        counterScale: 0.62,
        filterOpen: 1.06,
        riserOnEnd: true,
        taikoAccent: true,
        delaySend: 0.42,
      },
      chorus1: {
        id: 'chorus1',
        label: '沧浪破阵副歌',
        barRoots: jadeChorusRoots,
        barChords: jadeChorusChords,
        barArps: jadeChorusArps,
        leadNotes: jadeChorusLead,
        counterNotes: jadeGuzhengCounter,
        drumVariant: 'full',
        kickScale: 1.06,
        snareScale: 1.02,
        hatScale: 1.05,
        bassScale: 1.06,
        padScale: 1.06,
        arpScale: 0.94,
        leadScale: 1.08,
        counterScale: 0.96,
        filterOpen: 1.18,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.48,
      },
      bridge: {
        id: 'bridge',
        label: '月下停锋间奏',
        barRoots: jadeBridgeRoots,
        barChords: jadeBridgeChords,
        barArps: jadeBridgeArps,
        leadNotes: jadeBridgeLead,
        arpPattern: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, -1, -1, 2, -1, -1, -1],
        drumVariant: 'off',
        kickScale: 0,
        snareScale: 0,
        hatScale: 0.25,
        bassScale: 0.56,
        padScale: 0.98,
        arpScale: 1.0,
        leadScale: 0.96,
        counterScale: 0,
        filterOpen: 0.86,
        delaySend: 0.62,
      },
      build: {
        id: 'build',
        label: '擂鼓聚势',
        barRoots: jadeBridgeRoots,
        barChords: jadeBridgeChords,
        barArps: jadeBridgeArps,
        leadNotes: jadeVerseLead,
        counterNotes: jadeGuzhengCounter,
        drumVariant: 'build',
        kickScale: 1.04,
        snareScale: 1.0,
        hatScale: 1.04,
        bassScale: 1.04,
        padScale: 1.02,
        arpScale: 1.0,
        leadScale: 1.04,
        counterScale: 0.85,
        filterOpen: 1.14,
        riserOnEnd: true,
        taikoAccent: true,
        delaySend: 0.46,
      },
      chorusClimax: {
        id: 'chorusClimax',
        label: '无双终斩高潮',
        barRoots: jadeChorusRoots,
        barChords: jadeChorusChords,
        barArps: jadeChorusArps,
        leadNotes: jadeClimaxLead,
        counterNotes: jadeGuzhengCounter,
        drumVariant: 'full',
        kickScale: 1.12,
        snareScale: 1.08,
        hatScale: 1.1,
        bassScale: 1.1,
        padScale: 1.12,
        arpScale: 1.0,
        leadScale: 1.14,
        counterScale: 1.1,
        filterOpen: 1.24,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.52,
      },
      outro: {
        id: 'outro',
        label: '收刃归岚尾声',
        barRoots: jadeIntroRoots,
        barChords: jadeIntroChords,
        barArps: jadeIntroArps,
        leadNotes: jadeOutroLead,
        arpPattern: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, -1, -1, 1, -1, -1, -1],
        drumVariant: 'minimal',
        kickScale: 0.42,
        snareScale: 0,
        hatScale: 0.3,
        bassScale: 0.58,
        padScale: 0.9,
        arpScale: 0.92,
        leadScale: 0.84,
        counterScale: 0,
        filterOpen: 0.8,
        taikoAccent: true,
        delaySend: 0.6,
      },
    },
  },
};

/* ============================================================================
 * 5. KAIROS FINALE — 《凯罗斯终章 · Crown of Kairos》
 *    134 BPM · G Minor -> G Major (Picardy Triumph) · 80 Bars (10 Sections) · 2:23
 *    史诗交响混合电音战歌（独奏弦乐序幕 + 英雄圆号 + 战鼓推进 + 温情桥段 + 大调凯旋高潮）
 * ============================================================================ */

const KAIROS_FINALE_META: MusicTrackMeta = {
  id: 'kairos-finale',
  name: '凯罗斯终章',
  subtitle: '史诗交响电音终曲',
  bpm: 134,
  keyLabel: 'G Minor → Major',
  rootMidi: 67,
  scaleIntervals: [0, 2, 3, 5, 7, 10],
  accentHex: '#facc15',
  isFullAlbum: true,
  durationSec: 143,
  styleTag: '史诗交响',
};

const finaleIntroRoots: readonly [number, number, number, number, number, number, number, number] = [
  43, 39, 36, 38, 43, 39, 41, 38,
];
const finaleIntroChords: TrackSectionDef['barChords'] = [
  [55, 58, 62, 67], // Gm
  [51, 55, 58, 63], // Eb
  [48, 55, 58, 63], // Cm7
  [50, 55, 57, 62], // Dsus4
  [55, 58, 62, 67], // Gm
  [51, 55, 58, 63], // Eb
  [53, 57, 60, 65], // F
  [50, 54, 57, 62], // D (noble V -> Gm)
];
const finaleIntroArps: TrackSectionDef['barArps'] = [
  [67, 70, 74, 79], // G4 Bb4 D5 G5
  [63, 67, 70, 75], // Eb4 G4 Bb4 Eb5
  [63, 67, 72, 75], // Eb4 G4 C5 Eb5
  [62, 67, 69, 74], // D4 G4 A4 D5
  [67, 70, 74, 79],
  [63, 67, 70, 75],
  [65, 69, 72, 77],
  [62, 66, 69, 74],
];

const finaleChorusRoots: readonly [number, number, number, number, number, number, number, number] = [
  43, 39, 46, 41, 43, 39, 36, 38,
];
const finaleChorusChords: TrackSectionDef['barChords'] = [
  [55, 58, 62, 67], // Gm
  [51, 55, 58, 63], // Eb
  [58, 62, 65, 70], // Bb
  [53, 57, 60, 65], // F
  [55, 58, 62, 67], // Gm
  [51, 55, 58, 63], // Eb
  [48, 51, 55, 60], // Cm
  [50, 54, 57, 62], // D
];
const finaleChorusArps: TrackSectionDef['barArps'] = [
  [67, 70, 74, 79],
  [67, 70, 75, 79],
  [65, 70, 74, 77],
  [65, 69, 72, 77],
  [67, 70, 74, 79],
  [67, 70, 75, 79],
  [63, 67, 72, 75],
  [66, 69, 74, 78],
];

const finaleBridgeRoots: readonly [number, number, number, number, number, number, number, number] = [
  39, 46, 36, 43, 39, 36, 41, 38,
];
const finaleBridgeChords: TrackSectionDef['barChords'] = [
  [51, 55, 58, 62], // Ebmaj7
  [58, 62, 65, 69], // Bbmaj7
  [48, 55, 58, 62], // Cm9
  [55, 58, 62, 65], // Gm7
  [51, 55, 58, 62], // Ebmaj7
  [48, 55, 58, 62], // Cm9
  [53, 58, 60, 65], // Fsus4
  [50, 54, 57, 62], // D
];
const finaleBridgeArps: TrackSectionDef['barArps'] = [
  [67, 70, 74, 75],
  [65, 69, 74, 77],
  [63, 67, 70, 74],
  [65, 67, 70, 74],
  [67, 70, 74, 79],
  [63, 67, 72, 74],
  [65, 70, 72, 77],
  [66, 69, 74, 78],
];

// PICARDY G MAJOR TRIUMPH CHORDS! Luminous B natural & F# major lift!
const finaleTriumphRoots: readonly [number, number, number, number, number, number, number, number] = [
  43, 38, 40, 36, 43, 38, 36, 38,
];
const finaleTriumphChords: TrackSectionDef['barChords'] = [
  [55, 59, 62, 67], // G MAJOR!
  [50, 54, 57, 62], // D
  [52, 55, 59, 64], // Em
  [48, 52, 55, 60], // C
  [55, 59, 62, 67], // G MAJOR!
  [50, 54, 57, 62], // D
  [48, 52, 55, 62], // Cadd9
  [50, 54, 57, 62], // D
];
const finaleTriumphArps: TrackSectionDef['barArps'] = [
  [67, 71, 74, 79], // G4 B4 D5 G5
  [66, 69, 74, 78], // F#4 A4 D5 F#5
  [67, 71, 76, 79], // G4 B4 E5 G5
  [64, 67, 72, 76], // E4 G4 C5 E5
  [67, 71, 74, 79],
  [66, 69, 74, 78],
  [64, 67, 74, 79],
  [66, 69, 74, 81],
];

const finaleOutroRoots: readonly [number, number, number, number, number, number, number, number] = [
  36, 38, 43, 40, 36, 38, 43, 43,
];
const finaleOutroChords: TrackSectionDef['barChords'] = [
  [48, 52, 55, 60], // C
  [50, 54, 57, 62], // D
  [55, 59, 62, 67], // G
  [52, 55, 59, 64], // Em
  [48, 52, 55, 60], // C
  [50, 55, 57, 62], // Dsus4
  [55, 58, 62, 67], // Gm (seamless turn back to Intro!)
  [55, 58, 62, 67], // Gm
];
const finaleOutroArps: TrackSectionDef['barArps'] = [
  [64, 67, 72, 76],
  [66, 69, 74, 78],
  [67, 71, 74, 79],
  [67, 71, 76, 79],
  [64, 67, 72, 76],
  [62, 67, 69, 74],
  [67, 70, 74, 79],
  [67, 70, 74, 79],
];

const finaleVerseLead: Record<number, MelodyNoteTuple> = {
  0: [74, 6, 0.9], // D5
  8: [79, 6, 0.94], // G5
  16: [75, 4, 0.9], // Eb5
  20: [74, 4, 0.88], // D5
  24: [70, 6, 0.86], // Bb4
  32: [72, 6, 0.9], // C5
  40: [75, 6, 0.92], // Eb5
  48: [74, 10, 0.92], // D5
  64: [74, 4, 0.92], // D5
  68: [77, 4, 0.94], // F5
  72: [79, 6, 0.98], // G5
  80: [82, 4, 0.98], // Bb5
  84: [79, 4, 0.94], // G5
  88: [75, 6, 0.92], // Eb5
  96: [77, 6, 0.94], // F5
  104: [79, 6, 0.96], // G5
  112: [81, 8, 0.98], // A5
  122: [78, 5, 0.94], // F#5
};

const finaleChorusLead: Record<number, MelodyNoteTuple> = {
  0: [79, 4, 1.0], // G5
  4: [82, 4, 1.0], // Bb5
  8: [86, 6, 1.0], // D6!
  16: [82, 4, 0.96], // Bb5
  20: [79, 4, 0.94], // G5
  24: [75, 6, 0.94], // Eb5
  32: [77, 4, 0.96], // F5
  36: [79, 4, 0.98], // G5
  40: [82, 6, 1.0], // Bb5
  48: [81, 6, 0.98], // A5
  56: [77, 6, 0.94], // F5
  64: [79, 4, 1.0], // G5
  68: [82, 4, 1.0], // Bb5
  72: [86, 6, 1.0], // D6
  80: [87, 4, 1.0], // Eb6
  84: [86, 4, 0.98], // D6
  88: [82, 6, 0.96], // Bb5
  96: [84, 6, 0.98], // C6
  104: [82, 6, 0.96], // Bb5
  112: [81, 6, 0.98], // A5
  120: [78, 6, 0.96], // F#5
};

const finaleCelloCounter: Record<number, MelodyNoteTuple> = {
  0: [67, 10, 0.8],
  12: [70, 4, 0.78],
  16: [70, 10, 0.8],
  28: [67, 4, 0.78],
  32: [70, 10, 0.82],
  44: [74, 4, 0.82],
  48: [72, 12, 0.82],
  64: [74, 10, 0.84],
  76: [79, 4, 0.84],
  80: [75, 10, 0.84],
  92: [74, 4, 0.82],
  96: [72, 10, 0.84],
  108: [75, 4, 0.84],
  112: [74, 12, 0.86],
};

const finaleBridgeLead: Record<number, MelodyNoteTuple> = {
  0: [74, 8, 0.84],
  10: [75, 6, 0.86],
  16: [74, 10, 0.84],
  32: [72, 8, 0.82],
  42: [74, 6, 0.84],
  48: [70, 10, 0.8],
  64: [75, 8, 0.86],
  74: [79, 6, 0.9],
  80: [77, 8, 0.88],
  96: [77, 6, 0.88],
  104: [79, 6, 0.9],
  112: [81, 10, 0.94],
};

// Glorious G Major Victory Anthem!
const finaleTriumphLead: Record<number, MelodyNoteTuple> = {
  0: [79, 4, 1.0], // G5
  4: [83, 4, 1.0], // B5 (PICARDY MAJOR JOY!)
  8: [86, 6, 1.0], // D6!
  16: [86, 4, 1.0], // D6
  20: [83, 4, 0.98], // B5
  24: [81, 6, 0.96], // A5
  32: [83, 4, 1.0], // B5
  36: [86, 4, 1.0], // D6
  40: [88, 6, 1.0], // E6!
  48: [86, 6, 0.98], // D6
  56: [84, 6, 0.96], // C6
  64: [83, 4, 1.0], // B5
  68: [86, 4, 1.0], // D6
  72: [91, 6, 1.0], // G6 CROWN PEAK!
  80: [90, 4, 1.0], // F#6
  84: [86, 4, 0.98], // D6
  88: [83, 6, 0.96], // B5
  96: [84, 4, 0.98], // C6
  100: [86, 4, 1.0], // D6
  104: [88, 6, 1.0], // E6
  112: [86, 12, 1.0], // D6 glorious hold!
};

const finaleTriumphCounter: Record<number, MelodyNoteTuple> = {
  0: [71, 12, 0.86], // B4 major warmth
  16: [74, 12, 0.86], // D5
  32: [76, 12, 0.88], // E5
  48: [72, 12, 0.86], // C5
  64: [74, 12, 0.9], // D5
  80: [78, 12, 0.9], // F#5
  96: [76, 12, 0.9], // E5
  112: [78, 12, 0.92], // F#5
};

const finaleOutroLead: Record<number, MelodyNoteTuple> = {
  0: [84, 8, 0.86],
  16: [86, 8, 0.86],
  32: [83, 10, 0.84],
  48: [79, 10, 0.8],
  64: [76, 8, 0.78],
  80: [74, 10, 0.76],
  96: [74, 10, 0.72],
  112: [79, 14, 0.68],
};

const KAIROS_FINALE_SCORE: MusicTrackScore = {
  meta: KAIROS_FINALE_META,
  barRoots: finaleChorusRoots,
  barChords: finaleChorusChords,
  barArps: finaleChorusArps,
  kick: {
    style: 'cinema-taiko',
    steps: [1.1, 0, 0, 0, 0, 0, 0.84, 0, 1.04, 0, 0.86, 0, 0, 0, 0, 0],
    layer1Steps: [1.12, 0, 0, 0, 0, 0, 0.88, 0, 1.06, 0, 0.9, 0, 0, 0, 0.72, 0],
    layer2Steps: [1.14, 0, 0.58, 0, 0, 0, 0.9, 0, 1.08, 0, 0.92, 0, 0, 0, 0.78, 0],
    turnaroundBars: [3, 7],
    turnaroundSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.9, 0, 0.88, 0, 0.88, 0],
    startHz: 140,
    endHz: 40,
    pitchDurMult: 0.48,
    ampDurMult: 0.98,
    baseGain: 0.195,
    clickHz: 360,
    clickGain: 0.048,
    drive: true,
  },
  snare: {
    style: 'cinema-tom',
    steps: [0, 0, 0, 0, 1.04, 0, 0, 0, 0, 0, 0, 0, 1.04, 0, 0, 0],
    layer1Steps: [0, 0, 0, 0, 1.06, 0, 0, 0.3, 0, 0, 0, 0, 1.06, 0, 0, 0.4],
    fillBars: [3, 7],
    fillSteps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.06, 0, 0.68, 0.84],
    bodyStartHz: 184,
    bodyEndHz: 104,
    noiseFreqHz: 1580,
    noiseQ: 0.95,
    baseGain: 0.108,
    durMult: 1.1,
  },
  hat: {
    style: 'cyber-tick',
    steps: [0.6, 0, 0.56, 0, 0.6, 0, 0.56, 0, 0.6, 0, 0.58, 0, 0.6, 0, 0.62, 0],
    layer2Steps: [0.68, 0.28, 0.64, 0.28, 0.68, 0.28, 0.64, 0.28, 0.68, 0.28, 0.66, 0.28, 0.68, 0.28, 0.7, 0.34],
    openFreqHz: 8000,
    closedFreqHz: 9800,
    baseGain: 0.034,
    crashOnSection: true,
  },
  bass: {
    style: 'orchestral-sub',
    steps: [
      b(0, { accent: true, durSteps: 1.8 }),
      null,
      b(0, { durSteps: 1.4, vel: 0.8 }),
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
      b(7, { durSteps: 1.5, vel: 0.86 }),
      null,
    ],
    baseGain: 0.102,
    filterStartHz: 920,
    filterEndHz: 220,
    filterQ: 1.7,
    accentFilterHz: 1220,
    sidechainBeats: true,
    subGain: 0.08,
    drive: true,
  },
  pad: {
    style: 'epic-orchestra',
    triggerSteps: [0],
    durSteps: 14.5,
    attackSteps: 1.4,
    baseGain: 0.048,
    filterStartHz: 1280,
    filterEndHz: 520,
    detuneCents: 8,
  },
  arp: {
    style: 'staccato-strings',
    pattern: [0, -1, 1, -1, 2, -1, 3, -1, 0, -1, 2, -1, 3, -1, 1, -1],
    baseGain: 0.034,
    durMult: 1.05,
    filterStartHz: 2050,
    filterEndHz: 580,
    filterQ: 1.35,
    echoMix: 0,
    echoOnEvenBeats: false,
  },
  lead: {
    style: 'epic-horn',
    notes: finaleChorusLead,
    baseGain: 0.048,
    filterStartHz: 2150,
    filterEndHz: 960,
    detuneCents: 6,
    echoMix: 0,
  },
  arrangement: {
    counterStyle: 'cello-counter',
    counterBaseGain: 0.036,
    delaySteps: 3,
    delayFeedback: 0.28,
    ambienceKind: 'starlight-air',
    ambienceGain: 0.009,
    sequence: [
      'intro',
      'verseA',
      'preChorus',
      'chorus1',
      'verseB',
      'bridge',
      'build',
      'chorus2',
      'triumphClimax',
      'outro',
    ],
    sections: {
      intro: {
        id: 'intro',
        label: '王冠序幕',
        barRoots: finaleIntroRoots,
        barChords: finaleIntroChords,
        barArps: finaleIntroArps,
        counterNotes: finaleCelloCounter,
        arpPattern: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, -1, 2, -1, -1, 1, -1],
        drumVariant: 'off',
        kickScale: 0,
        snareScale: 0,
        hatScale: 0,
        bassScale: 0.62,
        padScale: 0.92,
        arpScale: 0.9,
        leadScale: 0,
        counterScale: 0.72,
        filterOpen: 0.8,
        taikoAccent: true,
        delaySend: 0.44,
      },
      verseA: {
        id: 'verseA',
        label: '征途进军',
        barRoots: finaleIntroRoots,
        barChords: finaleIntroChords,
        barArps: finaleIntroArps,
        leadNotes: finaleVerseLead,
        drumVariant: 'groove',
        kickScale: 0.94,
        snareScale: 0.88,
        hatScale: 0.88,
        bassScale: 0.96,
        padScale: 0.94,
        arpScale: 0.92,
        leadScale: 0.96,
        counterScale: 0,
        filterOpen: 1.0,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.36,
      },
      preChorus: {
        id: 'preChorus',
        label: '战鼓压境',
        barRoots: finaleChorusRoots,
        barChords: finaleChorusChords,
        barArps: finaleChorusArps,
        leadNotes: finaleVerseLead,
        counterNotes: finaleCelloCounter,
        drumVariant: 'build',
        kickScale: 1.04,
        snareScale: 1.0,
        hatScale: 1.02,
        bassScale: 1.04,
        padScale: 1.04,
        arpScale: 0.98,
        leadScale: 1.02,
        counterScale: 0.76,
        filterOpen: 1.12,
        riserOnEnd: true,
        taikoAccent: true,
        delaySend: 0.38,
      },
      chorus1: {
        id: 'chorus1',
        label: '秘藏决战副歌',
        barRoots: finaleChorusRoots,
        barChords: finaleChorusChords,
        barArps: finaleChorusArps,
        leadNotes: finaleChorusLead,
        counterNotes: finaleCelloCounter,
        drumVariant: 'full',
        kickScale: 1.08,
        snareScale: 1.06,
        hatScale: 1.06,
        bassScale: 1.08,
        padScale: 1.12,
        arpScale: 0.96,
        leadScale: 1.1,
        counterScale: 0.98,
        filterOpen: 1.22,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.44,
      },
      verseB: {
        id: 'verseB',
        label: '疾驰突围',
        barRoots: finaleIntroRoots,
        barChords: finaleIntroChords,
        barArps: finaleIntroArps,
        leadNotes: finaleVerseLead,
        drumVariant: 'full',
        kickScale: 1.04,
        snareScale: 1.0,
        hatScale: 1.06,
        bassScale: 1.04,
        padScale: 0.96,
        arpScale: 1.0,
        leadScale: 1.02,
        counterScale: 0,
        filterOpen: 1.1,
        delaySend: 0.38,
      },
      bridge: {
        id: 'bridge',
        label: '星尘回望间奏',
        barRoots: finaleBridgeRoots,
        barChords: finaleBridgeChords,
        barArps: finaleBridgeArps,
        leadNotes: finaleBridgeLead,
        arpPattern: [0, -1, -1, -1, 1, -1, 2, -1, 3, -1, -1, -1, 2, -1, 1, -1],
        drumVariant: 'off',
        kickScale: 0,
        snareScale: 0,
        hatScale: 0.22,
        bassScale: 0.6,
        padScale: 1.04,
        arpScale: 0.94,
        leadScale: 0.96,
        counterScale: 0,
        filterOpen: 0.86,
        delaySend: 0.56,
      },
      build: {
        id: 'build',
        label: '最终总攻蓄势',
        barRoots: finaleBridgeRoots,
        barChords: finaleBridgeChords,
        barArps: finaleBridgeArps,
        leadNotes: finaleVerseLead,
        counterNotes: finaleCelloCounter,
        drumVariant: 'build',
        kickScale: 1.06,
        snareScale: 1.04,
        hatScale: 1.06,
        bassScale: 1.06,
        padScale: 1.08,
        arpScale: 1.0,
        leadScale: 1.06,
        counterScale: 0.88,
        filterOpen: 1.18,
        riserOnEnd: true,
        taikoAccent: true,
        delaySend: 0.42,
      },
      chorus2: {
        id: 'chorus2',
        label: '终章全编副歌',
        barRoots: finaleChorusRoots,
        barChords: finaleChorusChords,
        barArps: finaleChorusArps,
        leadNotes: finaleChorusLead,
        counterNotes: finaleCelloCounter,
        drumVariant: 'full',
        kickScale: 1.1,
        snareScale: 1.08,
        hatScale: 1.1,
        bassScale: 1.1,
        padScale: 1.14,
        arpScale: 0.98,
        leadScale: 1.12,
        counterScale: 1.05,
        filterOpen: 1.24,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.46,
      },
      triumphClimax: {
        id: 'triumphClimax',
        label: 'G大调凯旋高潮',
        barRoots: finaleTriumphRoots,
        barChords: finaleTriumphChords,
        barArps: finaleTriumphArps,
        leadNotes: finaleTriumphLead,
        counterNotes: finaleTriumphCounter,
        drumVariant: 'full',
        kickScale: 1.14,
        snareScale: 1.1,
        hatScale: 1.14,
        bassScale: 1.12,
        padScale: 1.2,
        arpScale: 1.0,
        leadScale: 1.16,
        counterScale: 1.14,
        filterOpen: 1.3,
        crashOnStart: true,
        taikoAccent: true,
        delaySend: 0.52,
      },
      outro: {
        id: 'outro',
        label: '凯旋归程尾声',
        barRoots: finaleOutroRoots,
        barChords: finaleOutroChords,
        barArps: finaleOutroArps,
        leadNotes: finaleOutroLead,
        counterNotes: finaleTriumphCounter,
        arpPattern: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, -1, -1, 2, -1, -1, -1],
        drumVariant: 'minimal',
        kickScale: 0.42,
        snareScale: 0,
        hatScale: 0.3,
        bassScale: 0.62,
        padScale: 0.94,
        arpScale: 0.9,
        leadScale: 0.86,
        counterScale: 0.6,
        filterOpen: 0.82,
        taikoAccent: true,
        delaySend: 0.56,
      },
    },
  },
};

export const ALBUM_TRACK_METAS: readonly MusicTrackMeta[] = [
  DELVE_NOIR_META,
  TOWER_ASCENSION_META,
  ORBITAL_DRIFT_META,
  JADE_BLADE_META,
  KAIROS_FINALE_META,
];

export const ALBUM_TRACK_SCORES: Record<AlbumTrackId, MusicTrackScore> = {
  'delve-noir': DELVE_NOIR_SCORE,
  'tower-ascension': TOWER_ASCENSION_SCORE,
  'orbital-drift': ORBITAL_DRIFT_SCORE,
  'jade-blade': JADE_BLADE_SCORE,
  'kairos-finale': KAIROS_FINALE_SCORE,
};
