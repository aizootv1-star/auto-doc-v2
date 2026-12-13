import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig25D, MicroBeatZoom } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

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
  isVertical: boolean;
}> = ({ ev, index, ink, danger, accent, bg, isVertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const reveal = useWordReveal(ev.year, 0.25 + index * 0.4);
  const pop = spring({
    frame: Math.max(0, frame - (6 + index * 8)),
    fps,
    config: { damping: 14, stiffness: 145 },
  });
  const k = Math.min(1, reveal * 0.6 + pop * 0.4);

  return (
    <div
      style={{
        textAlign: 'left',
        transform: isVertical
          ? `translateX(${interpolate(k, [0, 1], [32, 0])}px)`
          : `translateY(${interpolate(k, [0, 1], [36, 0])}px)`,
        opacity: k,
        display: isVertical ? 'flex' : 'block',
        alignItems: 'center',
        gap: isVertical ? 22 : 0,
      }}
    >
      <div
        style={{
          fontFamily: EDITORIAL_FONTS.poster,
          fontSize: isVertical ? 64 : 100,
          lineHeight: 0.92,
          fontWeight: 900,
          color: ev.highlight ? danger : ink,
          letterSpacing: '-0.02em',
          marginBottom: isVertical ? 0 : 24,
          minWidth: isVertical ? 170 : undefined,
        }}
      >
        {ev.year}
      </div>
      <div
        style={{
          width: isVertical ? 22 : 30,
          height: isVertical ? 22 : 30,
          borderRadius: '50%',
          flexShrink: 0,
          backgroundColor: ev.highlight ? danger : accent,
          border: `5px solid ${bg}`,
          marginBottom: isVertical ? 0 : 24,
        }}
      />
      <div
        style={{
          fontFamily: EDITORIAL_FONTS.editorial,
          fontSize: isVertical ? 34 : 40,
          lineHeight: /[\u0900-\u097F]/.test(ev.label) ? 1.24 : 1.12,
          fontWeight: 800,
          color: ev.highlight ? danger : ink,
          textTransform: /[\u0900-\u097F]/.test(ev.label) ? 'none' : 'uppercase',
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
  const { isVertical } = useViewportMetrics();
  const palette = useScenePalette(zone, 'timeline');

  const events = data?.events ?? [
    { year: 'PHASE 1', label: 'INITIAL LAUNCH' },
    { year: 'PHASE 2', label: 'SCALE MILESTONE', highlight: true },
  ];

  const glideX = isVertical
    ? 0
    : interpolate(frame, [0, Math.max(1, durationInFrames)], [120, -140], {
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
      fullBleedStage={!isVertical}
    >
      <CameraRig25D zoomPunch={1.05} tiltDeg={0.6}>
        <MicroBeatZoom peakScale={1.05}>
          <div
            style={{
              width: isVertical ? '100%' : 1960,
              position: 'relative',
              padding: isVertical ? '16px 8px' : '40px 88px',
              transform: `translateX(${glideX}px)`,
              display: 'flex',
              alignItems: 'center',
              height: '100%',
            }}
          >
            {isVertical ? (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 36,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 192,
                    top: 16,
                    bottom: 16,
                    width: 6,
                    backgroundColor: palette.cardBorder,
                  }}
                >
                  <div style={{ width: '100%', height: `${lineProgress * 100}%`, backgroundColor: palette.danger }} />
                </div>
                {events.slice(0, 4).map((ev, i) => (
                  <TimelineEventCol
                    key={i}
                    ev={ev}
                    index={i}
                    ink={palette.ink}
                    danger={palette.danger}
                    accent={palette.accent}
                    bg={palette.bg}
                    isVertical
                  />
                ))}
              </div>
            ) : (
              <div style={{ width: '100%', position: 'relative' }}>
                <div
                  style={{
                    position: 'absolute',
                    left: 40,
                    right: 40,
                    top: '48%',
                    height: 8,
                    backgroundColor: palette.cardBorder,
                  }}
                >
                  <div style={{ width: `${lineProgress * 100}%`, height: '100%', backgroundColor: palette.danger }} />
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${Math.max(1, events.length)}, 1fr)`,
                    gap: 40,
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
                      isVertical={false}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
