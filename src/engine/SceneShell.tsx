import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { BeatStyle, ZoneMode } from '../types';

/** Quantizes 60fps frame to tactile 12fps stop-motion steps (lemo-opuscar on-twos rule). */
export function useTactileFrame(stepFps = 12): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = Math.max(1, Math.round(fps / stepFps));
  return Math.floor(frame / step) * step;
}

/** Deterministic SVG paper & rough-edge displacement defs (from deenukhan/animation-styles). */
export const PaperRoughDefs: React.FC<{ id?: string }> = ({ id = 'vox-rough' }) => (
  <svg width={0} height={0} style={{ position: 'absolute', pointerEvents: 'none' }}>
    <defs>
      <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={7} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={2.8} xChannelSelector="R" yChannelSelector="G" result="d" />
        <feDropShadow in="d" dx={4} dy={8} stdDeviation={4} floodColor="#111827" floodOpacity={0.14} />
      </filter>
    </defs>
  </svg>
);

interface SceneShellProps {
  style: BeatStyle;
  zone?: ZoneMode;
  heroTitle: string;
  badgeText?: string;
  sourceCitation?: string;
  children: React.ReactNode;
}

export const SceneShell: React.FC<SceneShellProps> = ({
  style,
  zone,
  heroTitle,
  badgeText,
  sourceCitation,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, style)];

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const citationOpacity = interpolate(frame, [16, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const progressPct = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        padding: '44px 76px 150px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: EDITORIAL_FONTS.body,
        color: palette.ink,
      }}
    >
      <PaperRoughDefs />

      {/* Top Editorial Header (multi-property staggered entrance) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transform: `translateY(${interpolate(headerEnter, [0, 1], [-18, 0])}px) scale(${interpolate(headerEnter, [0, 1], [0.97, 1])})`,
          opacity: headerEnter,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 10,
              height: 36,
              borderRadius: 4,
              backgroundColor: palette.accent,
            }}
          />
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.display,
              fontSize: 34,
              fontWeight: 800,
              letterSpacing: '-0.02em',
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
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              padding: '8px 16px',
              borderRadius: 8,
              backgroundColor: palette.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(17,24,39,0.06)',
              border: `1.5px solid ${palette.cardBorder}`,
              color: palette.accent,
            }}
          >
            {badgeText}
          </div>
        )}
      </div>

      {/* Main Stage */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        {children}
      </div>

      {/* Source Citation Footer with Progress Underline (from explainer-data-cards) */}
      {sourceCitation && (
        <div
          style={{
            position: 'absolute',
            right: 76,
            bottom: 128,
            opacity: citationOpacity,
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 14,
            fontWeight: 600,
            padding: '6px 14px 8px',
            borderRadius: 6,
            backgroundColor: palette.isDark ? 'rgba(0,0,0,0.62)' : 'rgba(255,255,255,0.9)',
            border: `1px solid ${palette.cardBorder}`,
            color: palette.mutedInk,
            overflow: 'hidden',
          }}
        >
          <div>SOURCE / {sourceCitation}</div>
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
