import React from 'react';
import { interpolate } from 'remotion';
import { CameraRig25D } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

interface EconStep {
  label: string;
  value: string;
  kind?: 'in' | 'cost' | 'loss';
}

const EconStepCard: React.FC<{
  step: EconStep;
  index: number;
  color: string;
  mutedInk: string;
}> = ({ step, index, color, mutedInk }) => {
  const rev = useWordReveal(step.value, 0.25 + index * 0.28);
  return (
    <div
      style={{
        borderTop: `10px solid ${color}`,
        paddingTop: 26,
        opacity: rev,
        transform: `translateY(${interpolate(rev, [0, 1], [36, 0])}px)`,
      }}
    >
      <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 20, fontWeight: 800, color: mutedInk }}>
        {step.label}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 78, lineHeight: 0.96, color, marginTop: 14 }}>
        {step.value}
      </div>
    </div>
  );
};

export const HeroUnitEconomics: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    steps?: EconStep[];
  };
}> = ({ heroTitle, zone, shellMode, assets, sourceCitation, data }) => {
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'unitecon')];
  const steps: EconStep[] = data?.steps ?? [
    { label: 'GROSS REVENUE', value: '₹5,298 Cr', kind: 'in' },
    { label: 'MARKETING & CAC', value: '-₹4,100 Cr', kind: 'cost' },
    { label: 'INTEREST & OPS', value: '-₹9,443 Cr', kind: 'cost' },
    { label: 'NET BURN', value: '-₹8,245 Cr', kind: 'loss' },
  ];

  return (
    <SceneShell
      style="unitecon"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText="UNIT ECONOMICS"
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <CameraRig25D zoomPunch={1.04} tiltDeg={0.6}>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              width: '100%',
              display: 'grid',
              gridTemplateColumns: `repeat(${Math.min(4, steps.length)}, 1fr)`,
              gap: 28,
            }}
          >
            {steps.slice(0, 4).map((s, i) => {
              const color = s.kind === 'in' ? palette.emerald : s.kind === 'loss' ? palette.danger : palette.accent;
              return (
                <EconStepCard
                  key={i}
                  step={s}
                  index={i}
                  color={color}
                  mutedInk={palette.mutedInk}
                />
              );
            })}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
