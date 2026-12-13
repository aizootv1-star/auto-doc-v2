import React, { createContext, useContext } from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useChannelId } from '../theme/channelThemes';
import { EDITORIAL_FONTS, resolveChannelAwarePalette, type ZonePalette } from '../theme/editorialTheme';
import { WORLD_LAND_PATHS } from '../data/worldLandPaths';
import type { BeatStyle, ResolvedAssets, ShellMode, WordTimestamp, ZoneMode } from '../types';

export const BeatGridContext = createContext<number[]>([]);
export const SubtitleSafeContext = createContext<boolean>(false);

export function useCaptionsVisible(): boolean {
  return useContext(SubtitleSafeContext);
}

export interface WordSyncValue {
  words: WordTimestamp[];
  beatStartSec: number;
}

export const WordSyncContext = createContext<WordSyncValue>({
  words: [],
  beatStartSec: 0,
});

/** Deterministic 0..1 pulse peaking on nearby librosa audio beat_grid timestamps. */
export function useBeatGridPulse(windowSec = 0.14): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const peaks = useContext(BeatGridContext);
  const { beatStartSec } = useContext(WordSyncContext);
  if (!peaks || peaks.length === 0) return 0;
  const now = beatStartSec + frame / fps;
  let best = 0;
  for (let i = 0; i < peaks.length; i++) {
    const d = Math.abs(now - peaks[i]);
    if (d <= windowSec) {
      const p = 1 - d / windowSec;
      if (p > best) best = p;
    }
  }
  return best;
}

const HINDI_ALIAS_MAP: Record<string, string[]> = {
  'यूपीआई': ['upi'],
  'वीज़ा': ['visa'],
  'वीजा': ['visa'],
  'मास्टरकार्ड': ['mastercard'],
  'रूपे': ['rupay'],
  'रुपे': ['rupay'],
  'पेटीएम': ['paytm'],
  'फोनपे': ['phonepe'],
  'गूगल': ['google'],
  'एनपीसीआई': ['npci'],
  'आरबीआई': ['rbi'],
  'ज़ीरो': ['0', 'zero', 'free'],
  'जीरो': ['0', 'zero', 'free'],
  'शून्य': ['0', 'zero'],
  'एक': ['1', 'one'],
  'दो': ['2', 'two'],
  'तीन': ['3', 'three'],
  'चार': ['4', 'four'],
  'पांच': ['5', 'five'],
  'पाँच': ['5', 'five'],
  'दस': ['10', 'ten'],
  'बीस': ['20'],
  'इक्कीस': ['21'],
  'पच्चीस': ['25'],
  'तैंतालीस': ['43'],
  'अस्सी': ['80'],
  'सौ': ['100'],
  'प्रतिशत': ['percent', 'share'],
  'बिलियन': ['billion', '25.47b'],
  'करोड़': ['crore', 'cr'],
  'ओपन': ['open'],
  'रेल': ['rail', 'rails'],
  'बैंक': ['bank'],
  'कार्ड': ['card', 'cards'],
  'क्यूआर': ['qr'],
  'चाय': ['chai'],
  'स्टॉल': ['stall'],
  'मर्चेंट': ['merchant'],
  'सिंगापुर': ['singapore'],
  'फ्रांस': ['france'],
  'यूएई': ['uae'],
  'भारत': ['india'],
  'ग्लोबल': ['global'],
  'डिजिटल': ['digital'],
  'पब्लिक': ['public'],
  'मोनोपॉली': ['monopoly'],
};

const DEVANAGARI_TO_ASCII: Record<string, string> = {
  'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
  'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', 'ज़': 'z', 'फ़': 'f', 'ड़': 'r', 'ढ़': 'rh',
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
  'ं': 'n', 'ँ': 'n', '्': '', '़': '',
};

function expandWordCandidates(rawWord: string): string[] {
  const lower = rawWord.toLowerCase().trim();
  const clean = lower.replace(/[^a-z0-9\u0900-\u097f]/g, '');
  if (!clean) return [];
  const out = new Set<string>([clean]);
  const aliases = HINDI_ALIAS_MAP[clean];
  if (aliases) {
    for (const a of aliases) out.add(a);
  }
  if (/[\u0900-\u097f]/.test(clean)) {
    let translit = '';
    for (const ch of clean) {
      translit += DEVANAGARI_TO_ASCII[ch] ?? ch;
    }
    const tClean = translit.replace(/[^a-z0-9]/g, '');
    if (tClean.length >= 2) out.add(tClean);
  }
  return [...out];
}

/**
 * Millisecond-exact reveal locked to spoken word_timestamps.json inside the active beat.
 * Supports Hindi/Devanagari <-> English matching and never gets stuck at opacity: 0 on mismatch.
 */
export function useWordReveal(targetText?: string, fallbackSec = 0.45): number {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { words, beatStartSec } = useContext(WordSyncContext);

  let matched = false;
  let triggerFrame = 0;

  if (targetText && words.length > 0) {
    const cleanTarget = targetText.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]/g, '');
    const tokens = targetText
      .toLowerCase()
      .split(/[^a-z0-9\u0900-\u097f]+/)
      .filter((t) => t.length >= 2);
    const beatEndSec = beatStartSec + durationInFrames / fps;
    const match = words.find((w) => {
      if (w.startSec < beatStartSec - 0.1 || w.startSec > beatEndSec + 0.1) return false;
      const candidates = expandWordCandidates(w.text);
      if (candidates.length === 0) return false;
      for (const cw of candidates) {
        if (cleanTarget && cw.length >= 3 && cleanTarget.includes(cw)) return true;
        if (tokens.some((tok) => tok.length >= 3 && (cw.includes(tok) || (cw.length >= 3 && tok.includes(cw))))) return true;
      }
      return false;
    });
    if (match) {
      matched = true;
      const maxWait = Math.round(Math.min(4.0, (durationInFrames / fps) * 0.72) * fps);
      const rawFrame = Math.max(0, Math.round((match.startSec - beatStartSec) * fps));
      triggerFrame = Math.min(rawFrame, maxWait);
    }
  }

  if (!matched) {
    // No cross-script/exact match: reveal immediately (never stick at opacity: 0 waiting for fallbackSec)
    const immediateOffset = Math.min(6, Math.round(fallbackSec * 4));
    return spring({
      frame: frame + immediateOffset,
      fps,
      config: { damping: 14, stiffness: 165 },
    });
  }

  return spring({
    frame: Math.max(0, frame - triggerFrame),
    fps,
    config: { damping: 14, stiffness: 145 },
  });
}

/** Quantizes 60fps frame to tactile 12fps stop-motion steps (lemo-opuscar on-twos rule). */
export function useTactileFrame(stepFps = 12): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = Math.max(1, Math.round(fps / stepFps));
  return Math.floor(frame / step) * step;
}

/** Zero-overhead placeholder (removed heavy unused feTurbulence SVG filter for faster --gl=swangle rendering). */
export const PaperRoughDefs: React.FC<{ id?: string }> = () => null;

const FULLBLEED_DEFAULT_STYLES = new Set<string>([
  'archival',
  'geomap',
  'evidence',
  'candlestick',
  'chapter',
  'quote',
]);

const DARK_CINEMA_DEFAULT_STYLES = new Set<string>([
  'terminal',
  'dark-documentary',
  'dark-keynote',
  'security-xray',
  'thermal-camera',
]);

export function resolveShellMode(shellMode?: ShellMode, style?: BeatStyle): ShellMode {
  if (shellMode) return shellMode;
  if (style === 'praman-rekha') return 'editorial';
  if (style && FULLBLEED_DEFAULT_STYLES.has(style)) return 'fullbleed';
  if (style && DARK_CINEMA_DEFAULT_STYLES.has(style)) return 'dark-cinema';
  return 'dark-cinema';
}

export function useScenePalette(
  zone?: ZoneMode,
  style?: BeatStyle,
  shellMode?: ShellMode
): ZonePalette {
  const channel = useChannelId();
  return resolveChannelAwarePalette(channel, zone, style, resolveShellMode(shellMode, style));
}

export interface ViewportMetrics {
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  isVertical: boolean;
  isSquare: boolean;
  padX: number;
  padTop: number;
  bottomSafe: number;
  sourceBottomPx: number;
  fontScale: number;
}

export function useViewportMetrics(): ViewportMetrics {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const captionsVisible = useCaptionsVisible();
  const isVertical = height > width;
  const isSquare = Math.abs(width - height) < 120;
  const padX = isVertical ? 56 : 88;
  const padTop = isVertical ? 84 : 44;
  const bottomSafe = captionsVisible ? (isVertical ? 280 : 182) : isVertical ? 96 : 48;
  const sourceBottomPx = captionsVisible ? (isVertical ? 236 : 136) : isVertical ? 44 : 28;
  const fontScale = isVertical ? Math.min(1, width / 1080) * 0.72 : Math.min(1, height / 1080);

  return {
    width,
    height,
    fps,
    durationInFrames,
    isVertical,
    isSquare,
    padX,
    padTop,
    bottomSafe,
    sourceBottomPx,
    fontScale,
  };
}

interface SceneShellProps {
  style: BeatStyle;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  heroTitle: string;
  badgeText?: string;
  sourceCitation?: string;
  assets?: ResolvedAssets;
  hideHeader?: boolean;
  fullBleedStage?: boolean;
  hideBackdropMedia?: boolean;
  children: React.ReactNode;
}

export const SceneShell: React.FC<SceneShellProps> = ({
  style,
  zone,
  shellMode,
  heroTitle,
  badgeText,
  sourceCitation,
  assets,
  hideHeader = false,
  fullBleedStage = false,
  hideBackdropMedia = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames, isVertical, padX, bottomSafe, sourceBottomPx } =
    useViewportMetrics();
  const channel = useChannelId();
  const resolvedShell = resolveShellMode(shellMode, style);
  const palette = resolveChannelAwarePalette(channel, zone, style, resolvedShell);
  const beatPulse = useBeatGridPulse();

  const effectiveFullBleed = fullBleedStage;
  const showTopHeader = !hideHeader && resolvedShell === 'editorial';
  const bottomSafePx = bottomSafe;

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const citationOpacity = interpolate(frame, [12, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const progressPct = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bgScale = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bgPanX = interpolate(frame, [0, Math.max(1, durationInFrames)], [-14, 14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const hasPhotoOrVideo = !hideBackdropMedia && Boolean(assets?.video || assets?.photo);
  const scrimOverlay = hasPhotoOrVideo
    ? resolvedShell === 'editorial' && !palette.isDark
      ? 'linear-gradient(180deg, rgba(246,244,238,0.82) 0%, rgba(246,244,238,0.42) 45%, rgba(246,244,238,0.88) 100%)'
      : 'linear-gradient(180deg, rgba(8,12,20,0.68) 0%, rgba(8,12,20,0.20) 44%, rgba(8,12,20,0.78) 100%)'
    : palette.bgGradient;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: resolvedShell === 'dark-cinema' ? '#0B0F17' : palette.bg,
        fontFamily: EDITORIAL_FONTS.body,
        color: palette.ink,
        overflow: 'hidden',
      }}
    >
      <PaperRoughDefs />

      {/* LAYER (a): Full-Bleed Crisp Media Backdrop + Localized Readability Scrim */}
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {!hideBackdropMedia && assets?.video ? (
          <OffthreadVideo
            src={staticFile(assets.video)}
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter:
                palette.isDark || resolvedShell !== 'editorial'
                  ? 'contrast(1.06) saturate(1.08) brightness(0.86)'
                  : 'contrast(1.04) brightness(0.95) saturate(0.85) opacity(0.45)',
            }}
          />
        ) : !hideBackdropMedia && assets?.photo ? (
          <Img
            src={staticFile(assets.photo)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${bgScale}) translate3d(${bgPanX}px, 0, 0)`,
              filter:
                palette.isDark || resolvedShell !== 'editorial'
                  ? 'contrast(1.07) saturate(1.12) brightness(0.84)'
                  : 'contrast(1.04) saturate(0.9) brightness(0.96) opacity(0.42)',
            }}
          />
        ) : resolvedShell === 'dark-cinema' ? (
          <AbsoluteFill
            style={{
              background:
                'radial-gradient(circle at 50% 40%, rgba(30, 41, 59, 0.55) 0%, #090D16 74%)',
            }}
          />
        ) : (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid slice"
            style={{ width: '100%', height: '100%' }}
          >
            <rect
              width={width}
              height={height}
              fill={style === '2.5d' && palette.mode === 'paper' ? '#DFD4BA' : palette.bg}
            />
            {style === '2.5d' && palette.mode === 'paper' && (
              <g
                transform={`translate(${isVertical ? -220 : 0}, ${isVertical ? Math.round(height * 0.25) : 120})`}
                opacity={0.14}
              >
                {WORLD_LAND_PATHS.map((d, idx) => (
                  <path key={`w-${idx}`} d={d} fill="#8C7B5C" stroke="#6E5F45" strokeWidth={1.1} />
                ))}
              </g>
            )}
            {/* Responsive architectural / cartographic grid */}
            {Array.from({ length: Math.ceil(width / 160) + 1 }).map((_, i) => (
              <line
                key={`v-${i}`}
                x1={i * 160}
                y1={0}
                x2={i * 160}
                y2={height}
                stroke={palette.gridLineColor}
                strokeWidth={1.5}
              />
            ))}
            {Array.from({ length: Math.ceil(height / 160) + 1 }).map((_, i) => (
              <line
                key={`h-${i}`}
                x1={0}
                y1={i * 160}
                x2={width}
                y2={i * 160}
                stroke={palette.gridLineColor}
                strokeWidth={1.5}
              />
            ))}
            <circle
              cx={width / 2}
              cy={height / 2}
              r={Math.min(width, height) * 0.42}
              fill="none"
              stroke={palette.gridLineColor}
              strokeWidth={2}
              strokeDasharray="10 10"
            />
          </svg>
        )}
        <AbsoluteFill style={{ background: scrimOverlay }} />
      </AbsoluteFill>

      {/* LAYER (b) + (c): Responsive Full-Frame Stage & Hammer Typography */}
      <AbsoluteFill
        style={{
          padding: effectiveFullBleed
            ? 0
            : `${isVertical ? (showTopHeader ? 72 : 84) : showTopHeader ? 36 : 58}px ${padX}px ${bottomSafePx}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {showTopHeader && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              padding: effectiveFullBleed ? `${isVertical ? 72 : 36}px ${padX}px 0` : 0,
              zIndex: 8,
              transform: `translateY(${interpolate(headerEnter, [0, 1], [-18, 0])}px)`,
              opacity: interpolate(headerEnter, [0, 1], [0.65, 1]),
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: isVertical ? 14 : 18, minWidth: 0, flex: 1 }}>
              <div
                style={{
                  width: isVertical ? 9 : 12,
                  height: isVertical ? 52 : 68,
                  borderRadius: 4,
                  flexShrink: 0,
                  backgroundColor: palette.accent,
                  transform: `scaleY(${1 + beatPulse * 0.18})`,
                }}
              />
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: isVertical ? 48 : 72,
                  lineHeight: /[\u0900-\u097F]/.test(heroTitle) ? 1.18 : 0.98,
                  fontWeight: /[\u0900-\u097F]/.test(heroTitle) ? 700 : 800,
                  letterSpacing: /[\u0900-\u097F]/.test(heroTitle) ? 0 : '0.01em',
                  textTransform: /[\u0900-\u097F]/.test(heroTitle) ? 'none' : 'uppercase',
                  color: palette.ink,
                }}
              >
                {heroTitle}
              </div>
            </div>
            {badgeText && (
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: isVertical ? 15 : 18,
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: isVertical ? '8px 12px' : '10px 18px',
                  borderRadius: 6,
                  flexShrink: 0,
                  backgroundColor: palette.isDark ? 'rgba(0,0,0,0.68)' : 'rgba(17,24,39,0.08)',
                  border: `2px solid ${palette.accent}`,
                  color: palette.accent,
                }}
              >
                {badgeText}
              </div>
            )}
          </div>
        )}

        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          {children}
        </div>
      </AbsoluteFill>

      {/* SOURCE: Attribution Tag (strictly respects active subtitle safe-zone) */}
      {sourceCitation && (
        <div
          style={{
            position: 'absolute',
            right: isVertical ? 40 : 56,
            left: isVertical ? 40 : undefined,
            bottom: sourceBottomPx,
            zIndex: 12,
            opacity: citationOpacity,
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: isVertical ? 14 : 14,
            fontWeight: 700,
            padding: '6px 12px 8px',
            borderRadius: 6,
            backgroundColor: palette.isDark || resolvedShell === 'fullbleed'
              ? 'rgba(0,0,0,0.72)'
              : 'rgba(255,255,255,0.92)',
            border: `1.5px solid ${palette.cardBorder}`,
            color: palette.isDark || resolvedShell === 'fullbleed' ? '#CBD5E1' : palette.mutedInk,
            overflow: 'hidden',
            textAlign: isVertical ? 'center' : 'left',
          }}
        >
          <div>SOURCE: {sourceCitation}</div>
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              height: 3,
              width: `${progressPct}%`,
              backgroundColor: palette.accent,
            }}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};
