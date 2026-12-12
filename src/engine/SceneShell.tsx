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
        if (cleanTarget && cw.length >= 2 && cleanTarget.includes(cw)) return true;
        if (tokens.some((tok) => cw.includes(tok) || (cw.length >= 3 && tok.includes(cw)))) return true;
      }
      return false;
    });
    if (match) {
      matched = true;
      const maxWait = Math.round(Math.min(1.1, (durationInFrames / fps) * 0.35) * fps);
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
  const { fps, durationInFrames } = useVideoConfig();
  const captionsVisible = useCaptionsVisible();
  const channel = useChannelId();
  const resolvedShell = resolveShellMode(shellMode, style);
  const palette = resolveChannelAwarePalette(channel, zone, style, resolvedShell);
  const beatPulse = useBeatGridPulse();

  const effectiveFullBleed = fullBleedStage;
  const showTopHeader = !hideHeader && resolvedShell === 'editorial';
  const bottomSafePx = captionsVisible ? 182 : 48;
  const sourceBottomPx = captionsVisible ? 136 : 28;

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
  const bgScale = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.07], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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

      {/* LAYER (a): Full-Bleed Graded Backdrop (Video B-Roll / Graded Photo / Clean Procedural Texture) */}
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {!hideBackdropMedia && assets?.video ? (
          <OffthreadVideo
            src={staticFile(assets.video)}
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: palette.isDark || resolvedShell === 'fullbleed'
                ? 'contrast(1.1) brightness(0.62) saturate(0.92)'
                : 'contrast(1.06) brightness(0.95) saturate(0.55) opacity(0.24)',
            }}
          />
        ) : !hideBackdropMedia && assets?.photo ? (
          <Img
            src={staticFile(assets.photo)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${bgScale})`,
              filter: palette.isDark || resolvedShell === 'dark-cinema'
                ? 'grayscale(0.55) contrast(1.16) brightness(0.38)'
                : 'grayscale(0.7) contrast(1.08) opacity(0.18)',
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
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ width: '100%', height: '100%' }}>
            <rect
              width={1920}
              height={1080}
              fill={style === '2.5d' && palette.mode === 'paper' ? '#DFD4BA' : palette.bg}
            />
            {style === '2.5d' && palette.mode === 'paper' && (
              <g transform="translate(0, 120)" opacity={0.14}>
                {WORLD_LAND_PATHS.map((d, idx) => (
                  <path key={`w-${idx}`} d={d} fill="#8C7B5C" stroke="#6E5F45" strokeWidth={1.1} />
                ))}
              </g>
            )}
            {/* Procedural architectural / cartographic full-bleed grid & latitude bands */}
            {Array.from({ length: 12 }).map((_, i) => (
              <line
                key={`v-${i}`}
                x1={i * 160}
                y1={0}
                x2={i * 160}
                y2={1080}
                stroke={palette.gridLineColor}
                strokeWidth={1.5}
              />
            ))}
            {Array.from({ length: 7 }).map((_, i) => (
              <line
                key={`h-${i}`}
                x1={0}
                y1={i * 160}
                x2={1920}
                y2={i * 160}
                stroke={palette.gridLineColor}
                strokeWidth={1.5}
              />
            ))}
            <circle
              cx={960}
              cy={540}
              r={460}
              fill="none"
              stroke={palette.gridLineColor}
              strokeWidth={2}
              strokeDasharray="10 10"
            />
          </svg>
        )}
        <AbsoluteFill style={{ background: palette.bgGradient }} />
      </AbsoluteFill>

      {/* LAYER (b) + (c): Full-Frame Stage & Hammer Typography */}
      <AbsoluteFill
        style={{
          padding: effectiveFullBleed ? 0 : `${showTopHeader ? 36 : 58}px 88px ${bottomSafePx}px`,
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
              padding: effectiveFullBleed ? '36px 72px 0' : 0,
              zIndex: 8,
              transform: `translateY(${interpolate(headerEnter, [0, 1], [-18, 0])}px)`,
              opacity: interpolate(headerEnter, [0, 1], [0.65, 1]),
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div
                style={{
                  width: 12,
                  height: 68,
                  borderRadius: 4,
                  backgroundColor: palette.accent,
                  transform: `scaleY(${1 + beatPulse * 0.18})`,
                }}
              />
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: 72,
                  lineHeight: 0.98,
                  fontWeight: 800,
                  letterSpacing: '0.01em',
                  textTransform: 'uppercase',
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
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  padding: '10px 18px',
                  borderRadius: 6,
                  backgroundColor: palette.isDark ? 'rgba(0,0,0,0.65)' : 'rgba(17,24,39,0.08)',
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
            right: 56,
            bottom: sourceBottomPx,
            zIndex: 12,
            opacity: citationOpacity,
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 14,
            fontWeight: 700,
            padding: '6px 12px 8px',
            borderRadius: 6,
            backgroundColor: palette.isDark || resolvedShell === 'fullbleed'
              ? 'rgba(0,0,0,0.72)'
              : 'rgba(255,255,255,0.92)',
            border: `1.5px solid ${palette.cardBorder}`,
            color: palette.isDark || resolvedShell === 'fullbleed' ? '#CBD5E1' : palette.mutedInk,
            overflow: 'hidden',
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
