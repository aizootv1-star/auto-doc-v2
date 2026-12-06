import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroIsometricCutaway: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    layers?: Array<{ title: string; metric: string; color?: string }>;
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'isometric')];

  const layers = data?.layers ?? [
    { title: 'CONSUMER APP & SALES', metric: '150M+ Users', color: '#0284C7' },
    { title: 'ACQUISITION ENGINE', metric: '$2.4B M&A', color: '#D97706' },
    { title: 'DEBT & LIABILITY CORE', metric: '$1.2B Term Loan', color: '#DC2626' },
  ];

  return (
    <SceneShell
      style="isometric"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="SYSTEM CUTAWAY"
      sourceCitation={sourceCitation}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'center', width: '100%' }}>
        {layers.slice(0, 3).map((layer, idx) => {
          const enter = spring({ frame: Math.max(0, frame - idx * 9), fps, config: { damping: 15, stiffness: 120 } });
          const lift = interpolate(enter, [0, 1], [60, 0]);
          return (
            <div
              key={idx}
              style={{
                width: 960,
                padding: '26px 40px',
                borderRadius: 20,
                backgroundColor: palette.cardBg,
                border: `3px solid ${layer.color ?? palette.accent}`,
                boxShadow: '0 20px 36px rgba(15, 23, 42, 0.14)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transform: `perspective(900px) rotateX(22deg) translateY(${lift}px)`,
                opacity: enter,
              }}
            >
              <div>
                <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 15, color: palette.mutedInk, fontWeight: 700 }}>
                  LAYER 0{idx + 1}
                </div>
                <div style={{ fontFamily: EDITORIAL_FONTS.display, fontSize: 30, fontWeight: 800, color: palette.ink }}>
                  {layer.title}
                </div>
              </div>
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 28,
                  fontWeight: 900,
                  color: layer.color ?? palette.accent,
                }}
              >
                {layer.metric}
              </div>
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};
