import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroSplitRivalry: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    leftName?: string;
    leftStat?: string;
    rightName?: string;
    rightStat?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'rivalry')];

  const leftEnter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const rightEnter = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 120 } });
  const vsPop = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 10, stiffness: 180 } });

  const leftLogo = assets?.logos?.[0]?.path;
  const rightLogo = assets?.logos?.[1]?.path;

  return (
    <SceneShell
      style="rivalry"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="HEAD-TO-HEAD"
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1520,
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          gap: 32,
          alignItems: 'center',
        }}
      >
        <div
          style={{
            backgroundColor: palette.cardBg,
            border: `2.5px solid ${palette.accentSecondary}`,
            borderRadius: 24,
            padding: '44px 36px',
            textAlign: 'center',
            transform: `translateX(${interpolate(leftEnter, [0, 1], [-80, 0])}px)`,
            opacity: leftEnter,
            boxShadow: palette.cardShadow,
          }}
        >
          {leftLogo && <Img src={staticFile(leftLogo)} style={{ width: 92, height: 92, objectFit: 'contain', marginBottom: 18 }} />}
          <div style={{ fontFamily: EDITORIAL_FONTS.display, fontSize: 40, fontWeight: 900 }}>{data?.leftName ?? 'INCUMBENT'}</div>
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 34, fontWeight: 800, color: palette.accentSecondary, marginTop: 14 }}>
            {data?.leftStat ?? '$22B Peak'}
          </div>
        </div>

        <div
          style={{
            width: 86,
            height: 86,
            borderRadius: '50%',
            backgroundColor: palette.danger,
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: EDITORIAL_FONTS.display,
            fontSize: 30,
            fontWeight: 900,
            transform: `scale(${vsPop})`,
          }}
        >
          VS
        </div>

        <div
          style={{
            backgroundColor: palette.cardBg,
            border: `2.5px solid ${palette.accent}`,
            borderRadius: 24,
            padding: '44px 36px',
            textAlign: 'center',
            transform: `translateX(${interpolate(rightEnter, [0, 1], [80, 0])}px)`,
            opacity: rightEnter,
            boxShadow: palette.cardShadow,
          }}
        >
          {rightLogo && <Img src={staticFile(rightLogo)} style={{ width: 92, height: 92, objectFit: 'contain', marginBottom: 18 }} />}
          <div style={{ fontFamily: EDITORIAL_FONTS.display, fontSize: 40, fontWeight: 900 }}>{data?.rightName ?? 'CHALLENGER'}</div>
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 34, fontWeight: 800, color: palette.accent, marginTop: 14 }}>
            {data?.rightStat ?? 'Profitable'}
          </div>
        </div>
      </div>
    </SceneShell>
  );
};
