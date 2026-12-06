import React from 'react';
import { Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroArchivalVideo: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    caption?: string;
    yearTag?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <SceneShell
      style="archival"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.yearTag ?? 'ARCHIVAL FOOTAGE'}
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1360,
          height: 620,
          borderRadius: 20,
          overflow: 'hidden',
          border: '3px solid rgba(248, 250, 252, 0.25)',
          boxShadow: '0 28px 64px rgba(0, 0, 0, 0.7)',
          position: 'relative',
          transform: `scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
          opacity: enter,
          backgroundColor: '#000',
        }}
      >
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
              transform: `scale(${interpolate(frame, [0, 180], [1.0, 1.08], { extrapolateRight: 'clamp' })})`,
            }}
          />
        ) : null}

        {data?.caption && (
          <div
            style={{
              position: 'absolute',
              left: 28,
              bottom: 24,
              padding: '10px 20px',
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              borderLeft: '4px solid #F59E0B',
              borderRadius: 6,
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 20,
              color: '#F8FAFC',
            }}
          >
            {data.caption}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
