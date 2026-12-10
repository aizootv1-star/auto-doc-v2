import React from 'react';
import { Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useMicroBeat } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useCaptionsVisible, useWordReveal } from './SceneShell';

export const HeroArchivalVideo: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    caption?: string;
    yearTag?: string;
  };
}> = ({ heroTitle, zone, shellMode, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const captionsVisible = useCaptionsVisible();
  const { isCutoutPhase } = useMicroBeat(2.0);
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const capRev = useWordReveal(data?.caption ?? heroTitle, 0.25);

  const lowerBottom = captionsVisible ? 192 : 72;
  const barW = interpolate(frame, [0, Math.max(20, durationInFrames * 0.65)], [0, 240], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
              transform: `scale(${interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.09])})`,
            }}
          />
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, transparent 45%, rgba(0,0,0,0.82) 100%)',
          }}
        />

        {/* Single clean lower-third editorial caption block with guaranteed safe clearance */}
        <div
          style={{
            position: 'absolute',
            left: 72,
            right: 72,
            bottom: lowerBottom,
            maxWidth: 1460,
            opacity: capRev * enter,
            transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
            <div style={{ width: barW, height: 5, backgroundColor: '#F59E0B', borderRadius: 3 }} />
            <span
              style={{
                fontFamily: EDITORIAL_FONTS.mono,
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: 3,
                color: '#F59E0B',
                textTransform: 'uppercase',
              }}
            >
              {data?.yearTag ?? 'GROUND REALITY'}
            </span>
          </div>

          <div
            style={{
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 72,
              lineHeight: 0.98,
              color: '#F8FAFC',
              textTransform: 'uppercase',
              textShadow: '0 8px 26px rgba(0,0,0,0.72)',
              transform: `scale(${isCutoutPhase ? 1.015 : 1})`,
              transformOrigin: 'left bottom',
            }}
          >
            {data?.caption ?? heroTitle}
          </div>
        </div>
      </div>
    </SceneShell>
  );
};
