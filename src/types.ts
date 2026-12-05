export type BeatStyle = '2d' | '2.5d' | '3d' | 'network' | 'quote';

export type ZoneMode = 'paper' | 'blueprint' | 'atlas';

export interface WorldPos {
  x: number;
  y: number;
  zoom?: number;
  tiltX?: number;
  tiltY?: number;
}

export type ReactionMood = 'shock' | 'secret' | 'boom' | 'tech' | 'warning';

export interface ResolvedLogo {
  slug: string;
  path: string;
}

export interface ResolvedAssets {
  logos?: ResolvedLogo[];
  photo?: string;
  reaction?: string;
}

export interface Beat2DItem {
  label: string;
  value: number;
  color?: string;
}

export interface Beat2DData {
  variant: 'bar-chart' | 'counter' | 'comparison';
  label: string;
  value: number;
  unit?: string;
  items?: Beat2DItem[];
}

export interface Beat25DVox {
  headline: string;
  highlightText?: string;
  subtext?: string;
  tag?: string;
}

export interface Beat3DBar {
  label: string;
  height: number;
}

export interface Beat3DScene {
  variant: 'globe' | 'towers' | 'blocks';
  title: string;
  accentColor?: string;
  bars?: Beat3DBar[];
}

export interface BeatNetworkData {
  title: string;
  subtitle?: string;
  hubLabel?: string;
}

export interface BeatQuote {
  quote: string;
  attribution?: string;
  highlightWord?: string;
}

export interface Beat {
  id: string;
  style: BeatStyle;
  zone?: ZoneMode;
  worldPos?: WorldPos;
  hero: string;
  narration: string;
  sfx?: 'none' | 'whoosh' | 'paper' | 'tick' | 'riser';
  durationInFrames: number;
  entities?: string[];
  imageQuery?: string;
  reactionMood?: ReactionMood;
  resolvedAssets?: ResolvedAssets;
  data2d?: Beat2DData;
  data25d?: Beat25DVox;
  data3d?: Beat3DScene;
  dataNetwork?: BeatNetworkData;
  dataQuote?: BeatQuote;
}

export interface WordTimestamp {
  text: string;
  startSec: number;
  endSec: number;
}

export interface BeatsDocument {
  title: string;
  fps: number;
  width: number;
  height: number;
  transitionFrames: number;
  audioDurationSec: number;
  totalFrames: number;
  beats: Beat[];
  captions: WordTimestamp[];
}
