import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

interface TimelineEvent {
  year: string;
  label: string;
  highlight?: boolean;
}

const TimelineEventCol: React.FC<{
  ev: TimelineEvent;
  index: number;
  ink: string;
  danger: string;
  accent: string;
  bg: string;
}> = ({ ev, index, ink, danger, accent, bg }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const reveal = useWordReveal(ev.year, 0.35 + index * 0.55);
  const pop = spring({
    frame: Math.max(0, frame - (8 + index * 10)),
    fps,
    config: { damping: 14, stiffness: 130 },
  });
  const k = Math.min(1, reveal * 0.6 + pop * 0.4);

  return (
    <div
      style={{
        textAlign: 'left',
        transform: `translateY(${interpolate(k, [0, 1], [36, 0])}px)`,
        opacity: k,
      }}
    >
      <div
        style={{
          fontFamily: EDITORIAL_FONTS.poster,
          fontSize: 108,
          lineHeight: 0.92,
          fontWeight: 900,
          color: ev.highlight ? danger : ink,
          letterSpacing: '-0.02em',
          marginBottom: 28,
        }}
      >
        {ev.year}
      </div>
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: '50%',
          backgroundColor: ev.highlight ? danger : accent,
          border: `5px solid ${bg}`,
          marginBottom: 28,
        }}
      />
      <div
        style={{
          fontFamily: EDITORIAL_FONTS.editorial,
          fontSize: 42,
          lineHeight: 1.12,
          fontWeight: 800,
          color: ev.highlight ? danger : ink,
          textTransform: 'uppercase',
        }}
      >
        {ev.label}
      </div>
    </div>
  );
};

export const HeroTimelineScroll: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    events?: TimelineEvent[];
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'timeline')];

  const events = data?.events ?? [
    { year: '2015', label: 'APP LAUNCH' },
    { year: '2019', label: 'DECACORN PEAK' },
    { year: '2022', label: '$22B VALUATION', highlight: true },
    { year: '2024', label: 'INSOLVENCY', highlight: true },
  ];

  // Full-frame horizontal camera glide across the timeline track
  const glideX = interpolate(frame, [0, Math.max(1, durationInFrames)], [220, -240], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lineProgress = interpolate(frame, [6, Math.max(30, durationInFrames * 0.72)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneShell
      style="timeline"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="CHRONOLOGY"
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <div
        style={{
          width: 2100,
          position: 'relative',
          padding: '40px 100px',
          transform: `translateX(${glideX}px)`,
        }}
      >
        {/* Full-bleed monumental axis track */}
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 80,
            top: '54%',
            height: 8,
            backgroundColor: palette.cardBorder,
          }}
        >
          <div
            style={{
              width: `${lineProgress * 100}%`,
              height: '100%',
              backgroundColor: palette.danger,
            }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${events.length}, 1fr)`,
            gap: 44,
            position: 'relative',
          }}
        >
          {events.map((ev, i) => (
            <TimelineEventCol
              key={i}
              ev={ev}
              index={i}
              ink={palette.ink}
              danger={palette.danger}
              accent={palette.accent}
              bg={palette.bg}
            />
          ))}
        </div>
      </div>
    </SceneShell>
  );
};
