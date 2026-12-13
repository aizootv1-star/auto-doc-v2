export type LegacyBeatStyle =
  | '2d'
  | '2.5d'
  | '3d'
  | 'network'
  | 'quote'
  | 'dossier'
  | 'candlestick'
  | 'spreadsheet'
  | 'evidence'
  | 'geomap'
  | 'terminal'
  | 'isometric'
  | 'rivalry'
  | 'archival'
  | 'newswall'
  | 'chapter'
  | 'timeline'
  | 'unitecon'
  | 'saas'
  | 'praman-rekha';

export type PramanPlateKind =
  | 'cover-monolith'
  | 'one-number'
  | 'exhibit-loupe'
  | 'counter-flip'
  | 'money-trail'
  | 'redflag-strip'
  | 'scorecard-dna'
  | 'aapke-liye'
  | 'geo-atlas'
  | 'data-chart'
  | 'mechanism-cad'
  | 'timeline-ledger'
  | 'dual-ledger'
  | 'fullbleed-photo';

export type PramanRevealKind =
  | 'caliper'
  | 'rip'
  | 'origami'
  | 'iris'
  | 'mask-swipe'
  | 'flash'
  | 'polaroid'
  | 'curtain-wing';

export interface BeatPramanRekha {
  plate?: PramanPlateKind;
  polarity?: 'daylight' | 'carbon';
  reveal?: PramanRevealKind;
  fileNumber?: string;
  exhibitTag?: string;
  kicker?: string;
  highlightPhrase?: string;
  statValue?: string;
  statLabel?: string;
  stamp?: string;
  claimText?: string;
  strikeText?: string;
  tetherTag?: string;
  terminalText?: string;
  odometerFrom?: number;
  odometerTo?: number;
  odometerPrefix?: string;
  odometerSuffix?: string;
  gaugeValue?: number;
  gaugeMax?: number;
  gaugeLabel?: string;
  newsOutlet?: string;
  newsDate?: string;
  newsExcerpt?: string;
  newsHighlights?: string[];
  brushCircle?: boolean;
  counterLabel?: string;
  counterBody?: string;
  verdictNote?: string;
  loupeExtract?: string;
  loupeDetail?: string;
  behindHeadline?: boolean;
  showSunSweep?: boolean;
  rows?: Array<{ label: string; value: string; alert?: boolean }>;
  receiptRows?: Array<{ label: string; value: string; alert?: boolean }>;
  liquidSegments?: Array<{ label: string; pct: number; value?: string; color?: string }>;
  scores?: Array<{ axis: string; score: number; max?: number }>;
  actions?: Array<{ num?: string; text: string }>;
  series?: Array<{ label: string; value: number; bandLabel?: string }>;
  progressRatio?: number;
}

export type OpuscarStyle =
  // Edit & Documentary (8)
  | 'caption-news' | 'newsreel' | 'countdown' | 'city-symphony'
  | 'visual-investigation' | 'kino-montage' | 'telestrator' | 'news-package'
  // Painting & Illustration (5)
  | 'crayon-book' | 'watercolor' | 'impasto' | 'urban-sketch' | 'colored-pencil'
  // Sketch & Board (7)
  | 'one-line' | 'whiteboard' | 'chalkboard' | 'sketchnote'
  | 'stick-explainer' | 'ipad-sketch' | 'marker-paper'
  // Traditional Crafts (7)
  | 'ink-wash' | 'shadow-puppet' | 'ukiyoe' | 'papercut-red'
  | 'paper-lantern' | 'stained-glass' | 'gilded-illumination'
  // Print & Printmaking (8)
  | 'risograph' | 'halftone-dossier' | 'woodcut' | 'engraving'
  | 'silkscreen-poster' | 'printed-long-take' | 'pop-art' | 'vintage-collage'
  // Graphic & Type (8)
  | 'swiss-motion' | 'spy-titles' | 'art-deco' | 'pictogram-motion'
  | 'bauhaus-shapes' | 'flat-space-explainer' | 'text-flash-cuts' | 'silhouette-rhythm'
  // Line Diagrams (8)
  | 'blueprint' | 'iso-infographic' | 'teardown' | 'hardcore-info'
  | 'precise-mechanism' | 'instruction-manual' | 'pen-plotter' | 'assembly-line-diagram'
  // Cartoons (6)
  | 'rubber-hose' | 'cel-anime-80s' | 'scifi-toon' | 'midcentury-toon'
  | 'comic-history' | 'manga-panels'
  // Games (4)
  | 'pixel-rpg' | 'hd-2d' | 'microgame' | 'game-show'
  // Film & Tape (5)
  | 'ascii-crt' | 'silent-film' | 'backrooms' | 'scratch-film' | 'double-exposure'
  // Screens & Interfaces (6)
  | 'dark-keynote' | 'living-screencast' | 'hologram-hud' | 'desktop-flythrough'
  | 'spreadsheet-film' | 'one-bit-dither'
  // Light & Lines (5)
  | 'circuit-board' | 'firefly-pointillism' | 'flow-field' | 'oscilloscope-math' | 'neon-tubes'
  // 3D & Miniature (8)
  | 'brick-toy' | 'paper-popup' | 'tilt-shift' | 'lowpoly-island'
  | 'glass-product' | 'memphis-diorama' | 'isometric-picture-book' | 'crayon-world'
  // Instruments & Evidence (8)
  | 'satellite-briefing' | 'briefing-board' | 'lidar-survey' | 'microscope'
  | 'archive-lighttable' | 'security-xray' | 'dark-documentary' | 'thermal-camera'
  // Data & Maps (6)
  | 'dataviz' | 'white-model' | 'data-physical' | 'transit-map'
  | 'map-explainer' | 'pip-simulation';

export type BeatStyle = LegacyBeatStyle | OpuscarStyle;

export type ZoneMode = 'paper' | 'blueprint' | 'atlas' | 'noir';
export type ChannelId = 'business' | 'geopolitics' | 'science' | 'mystery' | 'wealth' | 'postmortem';
export type ShellMode = 'fullbleed' | 'editorial' | 'dark-cinema';
export type TransitionMode = 'hard-cut' | 'zoom-in' | 'pan';
export type ChartMode = 'area-trend' | 'candles';
export type EpisodeMode = 'full' | 'short-test' | 'shorts-9x16';

export interface SubBeatCue {
  atRatio: number;
  focus: string;
  zoom?: number;
}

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
  cutoutSrc?: string;
  cutout?: string;
  video?: string;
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
  variant?: 'editorial' | 'odometer' | 'pin-drop' | 'evidence';
  statFrom?: number;
  statTarget?: number;
  statPrefix?: string;
  statSuffix?: string;
  statLabel?: string;
  figCaption?: string;
  pinLabel?: string;
  pinCoords?: [number, number];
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
  shellMode?: ShellMode;
  transitionMode?: TransitionMode;
  transitionFramesOut?: number;
  chartMode?: ChartMode;
  allowCutout?: boolean;
  showCaptions?: boolean;
  subBeats?: SubBeatCue[];
  worldPos?: WorldPos;
  hero: string;
  narration: string;
  displayText?: string;
  sourceCitation?: string;
  sfx?: string;
  durationInFrames: number;
  entities?: string[];
  imageQuery?: string;
  videoQuery?: string;
  flowPhotoPrompt?: string;
  flowCutoutPrompt?: string;
  flowVideoPrompt?: string;
  colab3dPrompt?: string;
  reactionMood?: ReactionMood;
  resolvedAssets?: ResolvedAssets;
  data2d?: Beat2DData;
  data25d?: Beat25DVox;
  data3d?: Beat3DScene;
  dataNetwork?: BeatNetworkData;
  dataQuote?: BeatQuote;
  dataPraman?: BeatPramanRekha;
  sceneData?: Record<string, any>;
  familyData?: Record<string, any>;
}

export interface WordTimestamp {
  text: string;
  startSec: number;
  endSec: number;
}

export interface BeatsDocument {
  title: string;
  slug?: string;
  channel?: ChannelId;
  episodeMode?: EpisodeMode;
  fps: number;
  width: number;
  height: number;
  transitionFrames: number;
  showBurnedSubtitles?: boolean;
  audioDurationSec?: number;
  totalFrames?: number;
  beats: Beat[];
  captions?: WordTimestamp[];
  wordTimestamps?: WordTimestamp[];
  beatGrid?: number[];
}
