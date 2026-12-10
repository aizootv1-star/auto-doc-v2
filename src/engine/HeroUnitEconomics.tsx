import React from 'react';
import { interpolate } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

export const HeroUnitEconomics: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    steps?: Array<{ label: string; value: string; kind?: 'in' | 'cost' | 'loss' }>;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'unitecon')];
  const steps = data?.steps ?? [
    { label: 'GROSS REVENUE', value: '₹5,298 Cr', kind: 'in' as const },
    { label: 'MARKETING & CAC', value: '-₹4,100 Cr', kind: 'cost' as const },
    { label: 'INTEREST & OPS', value: '-₹9,443 Cr', kind: 'cost' as const },
    { label: 'NET BURN', value: '-₹8,245 Cr', kind: 'loss' as const },
  ];

  return (
    <SceneShell
      style="unitecon"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="UNIT ECONOMICS"
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <div style={{ width: '100%', display: 'grid', gridTemplateColumns: `repeat(${Math.min(4, steps.length)}, 1fr)`, gap: 28 }}>
        {steps.slice(0, 4).map((s, i) => {
          const rev = useWordReveal(s.value, 0.25 + i * 0.3);
          const color = s.kind === 'in' ? palette.emerald : s.kind === 'loss' ? palette.danger : palette.accent;
          return (
            <div
              key={i}
              style={{
                borderTop: `10px solid ${color}`,
                paddingTop: 26,
                opacity: rev,
                transform: `translateY(${interpolate(rev, [0, 1], [36, 0])}px)`,
              }}
            >
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 20, fontWeight: 800, color: palette.mutedInk }}>
                {s.label}
              </div>
              <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 78, lineHeight: 0.96, color, marginTop: 14 }}>
                {s.value}
              </div>
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};
