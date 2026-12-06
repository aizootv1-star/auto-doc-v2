import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroUnitEconomics: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    steps?: Array<{ label: string; value: string; kind?: 'in' | 'cost' | 'loss' }>;
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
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
    >
      <div style={{ width: '100%', maxWidth: 1520, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18 }}>
        {steps.slice(0, 4).map((s, i) => {
          const enter = spring({ frame: Math.max(0, frame - i * 8), fps, config: { damping: 15, stiffness: 120 } });
          const color = s.kind === 'in' ? palette.emerald : s.kind === 'loss' ? palette.danger : palette.accent;
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  flex: 1,
                  backgroundColor: palette.cardBg,
                  border: `2.5px solid ${color}`,
                  borderRadius: 20,
                  padding: '32px 24px',
                  textAlign: 'center',
                  boxShadow: palette.cardShadow,
                  transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px)`,
                  opacity: enter,
                }}
              >
                <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 16, fontWeight: 700, color: palette.mutedInk }}>
                  {s.label}
                </div>
                <div style={{ fontFamily: EDITORIAL_FONTS.display, fontSize: 38, fontWeight: 900, color, marginTop: 14 }}>
                  {s.value}
                </div>
              </div>
              {i < steps.length - 1 && (
                <div style={{ fontSize: 36, fontWeight: 900, color: palette.mutedInk, opacity: enter }}>→</div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </SceneShell>
  );
};
