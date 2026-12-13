import type { Beat, TransitionMode } from '../types';

const HARD_CUT_STYLES = new Set<string>([
  'archival',
  'evidence',
  'chapter',
  'candlestick',
  'quote',
  'text-flash-cuts',
  'news-package',
]);

const ZOOM_IN_STYLES = new Set<string>([
  'geomap',
  'dossier',
  'newswall',
  'terminal',
  'satellite-briefing',
  'archive-lighttable',
  'visual-investigation',
]);

function isPramanCarbonCut(beat: Beat): boolean {
  if (beat.style !== 'praman-rekha') return false;
  if (beat.dataPraman?.polarity) return beat.dataPraman.polarity === 'carbon';
  const plt = beat.dataPraman?.plate ?? (beat.sceneData?.plate as string | undefined);
  return plt === 'counter-flip' || plt === 'redflag-strip';
}

function baseTransitionForBeat(beat: Beat): TransitionMode {
  if (
    beat.transitionMode === 'hard-cut' ||
    beat.transitionMode === 'zoom-in' ||
    beat.transitionMode === 'pan'
  ) {
    return beat.transitionMode;
  }
  // PRAMAN REKHA™: continuous camera pan across daylight sheets, hard-cut on carbon polarity flips!
  if (beat.style === 'praman-rekha') {
    if (isPramanCarbonCut(beat)) return 'hard-cut';
    if (beat.dataPraman?.plate === 'geo-atlas' || beat.dataPraman?.reveal === 'iris') return 'zoom-in';
    return 'pan';
  }
  if (HARD_CUT_STYLES.has(beat.style)) return 'hard-cut';
  if (ZOOM_IN_STYLES.has(beat.style)) return 'zoom-in';
  return 'pan';
}

/**
 * Deterministic transition resolver ensuring <= 2 consecutive 'pan' transitions.
 * Used identically by InfiniteWorldCanvas, cloud_preprocess.py, and watchdog_check.js
 * so hard-cuts use 0 overlap frames and pan/zoom-in use transitionFrames with 0ms A/V drift.
 */
export function resolveBeatTransitionModes(beats: readonly Beat[]): TransitionMode[] {
  const modes: TransitionMode[] = [];
  let consecutivePans = 0;

  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i];
    let mode = baseTransitionForBeat(beat);
    const isExplicit =
      beat.transitionMode === 'hard-cut' ||
      beat.transitionMode === 'zoom-in' ||
      beat.transitionMode === 'pan';

    if (!isExplicit && mode === 'pan' && consecutivePans >= 2) {
      mode = i % 2 === 0 ? 'zoom-in' : 'hard-cut';
    }

    consecutivePans = mode === 'pan' ? consecutivePans + 1 : 0;
    modes.push(mode);
  }
  return modes;
}

export function getBeatTransitionFramesOut(
  beat: Beat,
  idx: number,
  modes: readonly TransitionMode[],
  defaultOverlap = 12
): number {
  if (idx >= modes.length - 1) return 0;
  const mode = modes[idx] ?? 'pan';
  if (mode === 'hard-cut') return 0;
  if (typeof beat.transitionFramesOut === 'number' && Number.isFinite(beat.transitionFramesOut)) {
    return Math.max(0, Math.round(beat.transitionFramesOut));
  }
  return Math.max(0, Math.round(defaultOverlap));
}

export interface TimelineSegment {
  beat: Beat;
  idx: number;
  start: number;
  end: number;
  dur: number;
  stepOverlap: number;
  transitionOut: TransitionMode;
}

export function buildDeterministicTimeline(
  beats: readonly Beat[],
  defaultOverlap = 12
): TimelineSegment[] {
  const modes = resolveBeatTransitionModes(beats);
  let cursor = 0;
  return beats.map((beat, idx) => {
    const start = cursor;
    const dur = Math.max(1, beat.durationInFrames);
    const end = start + dur;
    const rawOverlap = getBeatTransitionFramesOut(beat, idx, modes, defaultOverlap);
    const stepOverlap =
      idx < beats.length - 1 ? Math.min(rawOverlap, Math.max(0, dur - 1)) : 0;
    cursor = end - stepOverlap;
    return {
      beat,
      idx,
      start,
      end,
      dur,
      stepOverlap,
      transitionOut: modes[idx] ?? 'pan',
    };
  });
}
