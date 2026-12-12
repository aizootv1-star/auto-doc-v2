import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig25D, MicroBeatZoom, useMicroBeat } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

interface NewsHeadline {
  outlet: string;
  date?: string;
  title?: string;
  headline?: string;
}

const NewsCardItem: React.FC<{
  item: NewsHeadline;
  index: number;
  isFocused: boolean;
  cardBg: string;
  cardBorder: string;
  ink: string;
  danger: string;
}> = ({ item, index, isFocused, cardBg, cardBorder, ink, danger }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isVertical } = useViewportMetrics();
  const displayHeadline = item.title || item.headline || item.outlet;
  const rev = useWordReveal(item.outlet, 0.2 + index * 0.35);
  const sweepProgress = interpolate(
    frame,
    [18 + index * 28, 44 + index * 28],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const pop = spring({
    frame: Math.max(0, frame - index * 10),
    fps,
    config: { damping: 15, stiffness: 135 },
  });

  return (
    <div
      style={{
        backgroundColor: cardBg,
        border: `2px solid ${isFocused ? '#D97706' : cardBorder}`,
        borderLeft: `10px solid ${isFocused ? danger : '#94A3B8'}`,
        borderRadius: 12,
        padding: '24px 32px',
        boxShadow: isFocused
          ? '0 22px 46px rgba(17, 24, 39, 0.16)'
          : '0 10px 24px rgba(17, 24, 39, 0.06)',
        opacity: rev * pop,
        transform: `translateY(${interpolate(pop, [0, 1], [28, 0])}px) scale(${isFocused ? 1.025 : 0.985})`,
        position: 'relative',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <span
          style={{
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 19,
            fontWeight: 800,
            color: danger,
            letterSpacing: '0.1em',
          }}
        >
          {item.outlet} • {item.date ?? 'REPORT'}
        </span>
        <span
          style={{
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 14,
            fontWeight: 700,
            color: '#64748B',
          }}
        >
          ARCHIVE #{index + 1}
        </span>
      </div>

      <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
        <div
          style={{
            position: 'absolute',
            left: -6,
            right: -6,
            bottom: 4,
            height: 22,
            backgroundColor: 'rgba(250, 204, 21, 0.42)',
            transformOrigin: 'left center',
            transform: `scaleX(${sweepProgress})`,
            borderRadius: 4,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'relative',
            fontFamily: EDITORIAL_FONTS.editorial,
            fontSize: isVertical ? 34 : 44,
            lineHeight: 1.14,
            fontWeight: 900,
            color: ink,
          }}
        >
          {displayHeadline}
        </div>
      </div>
    </div>
  );
};

export const HeroNewsWall: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    headlines?: NewsHeadline[];
  };
}> = ({ heroTitle, zone, shellMode, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { stage } = useMicroBeat(1.8);
  const palette = useScenePalette(zone, 'newswall', shellMode);

  const headlines = data?.headlines ?? [
    { outlet: 'PUBLIC RECORD', date: 'EXHIBIT A', title: 'Verified regulatory & market filing highlight' },
    { outlet: 'INDUSTRY REPORT', date: 'EXHIBIT B', title: 'Structural inflection documented across primary filings' },
  ];

  const blurPx = interpolate(frame, [0, 12], [4, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const visibleCount = Math.min(3, headlines.length);
  const focusedIdx = visibleCount > 0 ? stage % visibleCount : 0;

  return (
    <SceneShell
      style="newswall"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText="PRESS RECORD"
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <CameraRig25D zoomPunch={1.05} tiltDeg={0.7}>
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
            filter: `blur(${blurPx}px)`,
          }}
        >
          {headlines.slice(0, 3).map((h, i) => (
            <NewsCardItem
              key={i}
              item={h}
              index={i}
              isFocused={i === focusedIdx}
              cardBg={palette.cardBg}
              cardBorder={palette.cardBorder}
              ink={palette.ink}
              danger={palette.danger}
            />
          ))}
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
