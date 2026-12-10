import React from 'react';
import { interpolate } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

interface IsoLayer {
  title: string;
  metric: string;
  color?: string;
}

const IsometricLayerRow: React.FC<{
  layer: IsoLayer;
  index: number;
  defaultColor: string;
  isDark: boolean;
  ink: string;
  cardShadow: string;
}> = ({ layer, index, defaultColor, isDark, ink, cardShadow }) => {
  const rev = useWordReveal(layer.metric, 0.3 + index * 0.3);
  const col = layer.color ?? defaultColor;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '28px 42px',
        borderLeft: `12px solid ${col}`,
        backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.92)',
        boxShadow: cardShadow,
        transform: `perspective(900px) rotateX(6deg) translateY(${interpolate(rev, [0, 1], [34, 0])}px)`,
        opacity: rev,
      }}
    >
      <div style={{ fontFamily: EDITORIAL_FONTS.editorial, fontSize: 40, fontWeight: 900, color: ink }}>
        {layer.title}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 64, color: col }}>
        {layer.metric}
      </div>
    </div>
  );
};

export const HeroIsometricCutaway: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    layers?: IsoLayer[];
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'isometric')];
  const layers: IsoLayer[] = data?.layers ?? [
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
      assets={assets}
    >
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 28 }}>
        {layers.slice(0, 3).map((l, i) => (
          <IsometricLayerRow
            key={i}
            layer={l}
            index={i}
            defaultColor={palette.accent}
            isDark={palette.isDark}
            ink={palette.ink}
            cardShadow={palette.cardShadow}
          />
        ))}
      </div>
    </SceneShell>
  );
};
