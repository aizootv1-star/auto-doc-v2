import React from 'react';
import { Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  HalftoneCutoutFrame,
  KineticHeadline,
  MicroBeatZoom,
  useMicroBeat,
} from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useViewportMetrics, useWordReveal } from './SceneShell';

export const HeroArchivalVideo: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    caption?: string;
    yearTag?: string;
  };
}> = ({ heroTitle, zone, shellMode, allowCutout, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { width, isVertical, padX, bottomSafe } = useViewportMetrics();
  const { isCutoutPhase } = useMicroBeat(2.0);
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const capRev = useWordReveal(data?.caption ?? heroTitle, 0.2);

  const barW = interpolate(frame, [0, Math.max(20, durationInFrames * 0.6)], [0, isVertical ? 200 : 240], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const headlineText = data?.caption ?? heroTitle;

  return (
    <SceneShell
      style="archival"
      zone={zone}
      shellMode={shellMode ?? 'fullbleed'}
      heroTitle={heroTitle}
      badgeText={data?.yearTag ?? 'ARCHIVAL'}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
      hideBackdropMedia
    >
      <MicroBeatZoom peakScale={1.06}>
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
          {assets?.video ? (
            <OffthreadVideo
              src={staticFile(assets.video)}
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : assets?.photo ? (
            <Img
              src={staticFile(assets.photo)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.09], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })})`,
              }}
            />
          ) : null}

          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, transparent 40%, rgba(0,0,0,0.84) 100%)',
            }}
          />

          {/* Optional Floating Animated Foreground Cutout */}
          {allowCutout !== false && assets?.cutout && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: isVertical ? 120 : 64,
                display: 'flex',
                justifyContent: 'center',
                pointerEvents: 'none',
              }}
            >
              <HalftoneCutoutFrame
                src={staticFile(assets.cutout)}
                width={isVertical ? Math.min(620, width - 160) : 520}
                height={isVertical ? 560 : 420}
                delaySec={0.12}
              />
            </div>
          )}

          {/* Responsive Lower-Third Editorial Kinetic Headline */}
          <div
            style={{
              position: 'absolute',
              left: padX,
              right: padX,
              bottom: bottomSafe,
              opacity: capRev * enter,
              transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px) scale(${isCutoutPhase ? 1.015 : 1})`,
              transformOrigin: 'left bottom',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
              <div style={{ width: barW, height: 5, backgroundColor: '#F59E0B', borderRadius: 3 }} />
              <span
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: /[\u0900-\u097F]/.test(data?.yearTag ?? '') ? 0 : 3,
                  color: '#F59E0B',
                  textTransform: /[\u0900-\u097F]/.test(data?.yearTag ?? '') ? 'none' : 'uppercase',
                }}
              >
                {data?.yearTag ?? 'GROUND REALITY'}
              </span>
            </div>

            <KineticHeadline
              text={headlineText}
              highlightToken={headlineText.split(/\s+/)[0]}
              highlightColor="#F59E0B"
              color="#F8FAFC"
              fontSize={isVertical ? 64 : 74}
            />
          </div>
        </div>
      </MicroBeatZoom>
    </SceneShell>
  );
};
