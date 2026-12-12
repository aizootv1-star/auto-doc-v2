import React from 'react';
import { interpolate } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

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
  isVertical: boolean;
}> = ({ layer, index, defaultColor, isDark, ink, cardShadow, isVertical }) => {
  const rev = useWordReveal(layer.metric, 0.3 + index * 0.3);
  const col = layer.color ?? defaultColor;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isVertical ? 'column' : 'row',
        alignItems: isVertical ? 'flex-start' : 'center',
        justifyContent: 'space-between',
        gap: isVertical ? 10 : 20,
        padding: isVertical ? '22px 24px' : '28px 42px',
        borderLeft: `12px solid ${col}`,
        backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.92)',
        boxShadow: cardShadow,
        transform: `perspective(900px) rotateX(4deg) translateY(${interpolate(rev, [0, 1], [34, 0])}px)`,
        opacity: rev,
      }}
    >
      <div style={{ fontFamily: EDITORIAL_FONTS.editorial, fontSize: isVertical ? 30 : 40, fontWeight: 900, color: ink }}>
        {layer.title}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: isVertical ? 48 : 64, color: col }}>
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
  const palette = useScenePalette(zone, 'isometric');
  const { isVertical } = useViewportMetrics();
  const layers: IsoLayer[] = data?.layers ?? [
    { title: 'CORE LAYER', metric: 'PRIMARY', color: '#0284C7' },
    { title: 'SYSTEM NODE', metric: 'ACTIVE', color: '#D97706' },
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
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: isVertical ? 22 : 28 }}>
        {layers.slice(0, 3).map((l, i) => (
          <IsometricLayerRow
            key={i}
            layer={l}
            index={i}
            defaultColor={palette.accent}
            isDark={palette.isDark}
            ink={palette.ink}
            cardShadow={palette.cardShadow}
            isVertical={isVertical}
          />
        ))}
      </div>
    </SceneShell>
  );
};
