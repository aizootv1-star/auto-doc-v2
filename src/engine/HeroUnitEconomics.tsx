import React from 'react';
import { interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig25D, HalftoneCutoutFrame, MicroBeatZoom } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

interface EconStep {
  label: string;
  value?: string;
  amount?: string;
  kind?: 'in' | 'cost' | 'loss';
}

const EconStepCard: React.FC<{
  step: EconStep;
  index: number;
  color: string;
  mutedInk: string;
  isVertical: boolean;
}> = ({ step, index, color, mutedInk, isVertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const displayVal = String(step.value ?? step.amount ?? '').trim() || '—';
  const rev = useWordReveal(displayVal, 0.2 + index * 0.25);
  const fill = spring({
    frame: Math.max(0, frame - index * 7),
    fps,
    config: { damping: 14, stiffness: 150 },
  });

  return (
    <div
      style={{
        borderTop: isVertical ? undefined : `10px solid ${color}`,
        borderLeft: isVertical ? `10px solid ${color}` : undefined,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        borderRadius: isVertical ? 14 : 8,
        padding: isVertical ? '20px 26px' : '24px 20px',
        opacity: rev,
        transform: isVertical
          ? `translateX(${interpolate(rev, [0, 1], [40, 0])}px)`
          : `translateY(${interpolate(rev, [0, 1], [36, 0])}px)`,
      }}
    >
      <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: isVertical ? 22 : 20, fontWeight: 800, color: mutedInk }}>
        {step.label}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: isVertical ? 64 : 74, lineHeight: 0.96, color, marginTop: 10 }}>
        {displayVal}
      </div>
      <div style={{ marginTop: 12, width: '100%', height: 8, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${Math.round(fill * 100)}%`, height: '100%', backgroundColor: color }} />
      </div>
    </div>
  );
};

export const HeroUnitEconomics: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    steps?: EconStep[];
  };
}> = ({ heroTitle, zone, shellMode, allowCutout, assets, sourceCitation, data }) => {
  const palette = useScenePalette(zone, 'unitecon', shellMode);
  const { isVertical } = useViewportMetrics();
  const steps: EconStep[] = data?.steps ?? [];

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
      <CameraRig25D zoomPunch={1.05} tiltDeg={0.6}>
        <MicroBeatZoom peakScale={1.06}>
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isVertical ? 24 : 28,
            }}
          >
            {allowCutout !== false && assets?.cutout && isVertical && (
              <HalftoneCutoutFrame
                src={staticFile(assets.cutout)}
                width={320}
                height={240}
                delaySec={0.1}
              />
            )}
            <div
              style={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: isVertical ? '1fr' : `repeat(${Math.max(1, Math.min(4, steps.length))}, 1fr)`,
                gap: isVertical ? 20 : 28,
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
                    isVertical={isVertical}
                  />
                );
              })}
            </div>
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
