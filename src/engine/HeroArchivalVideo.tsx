import React from 'react';
import { Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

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
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const capRev = useWordReveal(data?.caption ?? heroTitle, 0.35);

  return (
    <SceneShell
      style="archival"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.yearTag ?? 'ARCHIVAL'}
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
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
            background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, transparent 45%, rgba(0,0,0,0.8) 100%)',
          }}
        />

        {data?.caption && (
          <div
            style={{
              position: 'absolute',
              left: 72,
              bottom: 165,
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 84,
              lineHeight: 0.96,
              color: '#F8FAFC',
              textTransform: 'uppercase',
              opacity: capRev * enter,
              maxWidth: 1400,
            }}
          >
            {data.caption}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
