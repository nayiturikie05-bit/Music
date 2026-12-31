export type NavSection = 'create' | 'lyrics' | 'studio' | 'library' | 'plans';

export type VocalType = 'Male vocals' | 'Female vocals' | 'Duet' | 'Choir' | 'Instrumental only';
export type CreationMode = 'Full song' | 'Instrumental' | 'Lyrics';

export type StemId = 'drums' | 'bass' | 'keys' | 'ensemble' | 'lead';

export interface ChordSpec {
  symbol: string;
  rootMidi: number; // e.g., 53 = F3
  quality: 'maj' | 'min' | 'maj7' | 'min7' | 'dom7' | 'sus4';
}

export interface DrumPattern {
  kick: number[]; // 16 steps (0 or 1)
  snare: number[];
  hat: number[];
  perc: number[];
}

export interface LyricSection {
  label: string; // e.g. "Intro", "Verse 1", "Chorus", "Bridge", "Outro"
  lines: string[];
  deliveryNote?: string;
}

export interface StoryboardScene {
  sceneNumber: number;
  timecode: string;
  section: string;
  visualDescription: string;
  cameraMovement: string;
  lightingPalette: string;
}

export interface SongProduction {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  genre: string;
  language: string;
  vocalType: VocalType;
  creationMode: CreationMode;
  mood: string;
  bpm: number;
  musicalKey: string;
  scale: 'major' | 'minor' | 'pentatonic' | 'dorian' | 'phrygian';
  timeSignature: string;
  durationEstimate: string;
  chords: ChordSpec[];
  drumPattern: DrumPattern;
  bassLine: number[]; // 16 steps, semitone offset from chord root or -1 for rest
  leadPattern: number[]; // 16 steps, scale degree index (0..7) or -1 for rest
  lyrics: LyricSection[];
  pronunciationGuide: string;
  vocalDirection: string;
  arrangementNotes: string[];
  mixingNotes: string[];
  coverImage: string;
  createdAt: string;
  isExample?: boolean;
  storyboard?: StoryboardScene[];
  promoCaption?: string;
}

export interface StemMixerState {
  volume: number; // 0..1
  muted: boolean;
  solo: boolean;
}

export type MixerMap = Record<StemId, StemMixerState>;

export interface MasterFxState {
  eqLow: number; // -12..12 dB
  eqMid: number;
  eqHigh: number;
  reverb: number; // 0..1
  pitchShift: number; // -6..6 semitones
}

export interface RemixAdvice {
  summary: string;
  extensionIdeas: string[];
  modulationTip: string;
  stemBalanceTips: string[];
  masteringChecklist: string[];
}

export interface PricingTier {
  id: string;
  name: string;
  audience: string;
  monthlyPrice: string;
  annualPrice: string;
  generationsLimit: string;
  audioExports: string;
  commercialRights: string;
  highlights: string[];
}
