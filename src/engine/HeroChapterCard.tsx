import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroChapterCard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    actNumber?: string;
    subtitle?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'chapter')];
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
  const barWidth = interpolate(frame, [8, 32], [0, 560], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <SceneShell
      style="chapter"
      zone={zone}
      heroTitle={heroTitle}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
    >
      <div style={{ textAlign: 'center', transform: `scale(${interpolate(enter, [0, 1], [0.9, 1])})`, opacity: enter }}>
        <div
          style={{
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: 6,
            color: palette.accent,
            textTransform: 'uppercase',
            marginBottom: 20,
          }}
        >
          {data?.actNumber ?? 'CHAPTER'}
        </div>
        <div
          style={{
            fontFamily: EDITORIAL_FONTS.poster,
            fontSize: 132,
            fontWeight: 900,
            color: palette.ink,
            lineHeight: 0.94,
            textTransform: 'uppercase',
          }}
        >
          {heroTitle}
        </div>
        <div style={{ width: barWidth, height: 8, backgroundColor: palette.accent, margin: '30px auto' }} />
        {data?.subtitle && (
          <div style={{ fontFamily: EDITORIAL_FONTS.editorial, fontSize: 38, color: palette.mutedInk, fontWeight: 700 }}>
            {data.subtitle}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
