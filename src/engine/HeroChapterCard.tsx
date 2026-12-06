import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';

export const HeroChapterCard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  data?: {
    actNumber?: string;
    subtitle?: string;
  };
}> = ({ heroTitle, zone, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'chapter')];

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
  const barWidth = interpolate(frame, [10, 36], [0, 420], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        padding: '80px 120px 140px',
        textAlign: 'center',
      }}
    >
      <div style={{ transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`, opacity: enter }}>
        <div
          style={{
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: '0.2em',
            color: palette.accent,
            marginBottom: 18,
          }}
        >
          {data?.actNumber ?? 'CHAPTER 01'}
        </div>
        <div
          style={{
            fontFamily: EDITORIAL_FONTS.display,
            fontSize: 78,
            fontWeight: 900,
            letterSpacing: '-0.03em',
            lineHeight: 1.08,
            color: palette.ink,
          }}
        >
          {heroTitle}
        </div>
        <div
          style={{
            width: barWidth,
            height: 8,
            borderRadius: 4,
            backgroundColor: palette.accent,
            margin: '26px auto',
          }}
        />
        {data?.subtitle && (
          <div style={{ fontFamily: EDITORIAL_FONTS.body, fontSize: 30, color: palette.mutedInk, fontWeight: 500 }}>
            {data.subtitle}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
