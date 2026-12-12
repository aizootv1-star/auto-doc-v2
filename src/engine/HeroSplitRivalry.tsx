import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  CameraRig25D,
  HalftoneCutoutFrame,
  MicroBeatZoom,
  useMicroBeat,
} from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ResolvedLogo, ShellMode, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

function resolveSideLogo(
  logos: ResolvedLogo[] | undefined,
  sideName: string,
  explicitSlug: string | undefined,
  fallbackIdx: number
): string | undefined {
  if (!logos || logos.length === 0) return undefined;
  if (explicitSlug) {
    const exact = logos.find((l) => l.slug.toLowerCase() === explicitSlug.toLowerCase());
    if (exact) return exact.path;
  }
  const sideLower = sideName.toLowerCase();
  const matched = logos.find((l) => sideLower.includes(l.slug.toLowerCase()));
  if (matched) return matched.path;
  return logos[fallbackIdx]?.path;
}

export const HeroSplitRivalry: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    leftName?: string;
    leftStat?: string;
    leftLogoSlug?: string;
    rightName?: string;
    rightStat?: string;
    rightLogoSlug?: string;
  };
}> = ({ heroTitle, zone, shellMode, allowCutout, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { width, height, isVertical } = useViewportMetrics();
  const { isReactionPhase } = useMicroBeat(2.0);
  const palette = useScenePalette(zone, 'rivalry', shellMode);

  const leftName = data?.leftName?.trim() || 'SIDE A';
  const leftStat = data?.leftStat?.trim() || '—';
  const rightName = data?.rightName?.trim() || 'SIDE B';
  const rightStat = data?.rightStat?.trim() || '—';

  const leftRev = useWordReveal(leftStat, 0.2);
  const rightRev = useWordReveal(rightStat, 0.65);
  const vsPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 10, stiffness: 190 },
  });
  const barLeft = interpolate(frame, [6, 32], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const barRight = interpolate(frame, [14, 42], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const leftLogo = resolveSideLogo(assets?.logos, leftName, data?.leftLogoSlug, 0);
  const rightLogo = resolveSideLogo(assets?.logos, rightName, data?.rightLogoSlug, 1);
  const centerCutout = allowCutout !== false ? assets?.cutout : undefined;

  return (
    <SceneShell
      style="rivalry"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText="VS SPLIT"
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage={!isVertical}
    >
      <CameraRig25D zoomPunch={1.06} tiltDeg={0.7}>
        <MicroBeatZoom peakScale={1.06}>
          <div
            style={{
              width: '100%',
              height: '100%',
              position: 'relative',
              display: 'flex',
              flexDirection: isVertical ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isVertical ? 28 : 0,
            }}
          >
            {/* Responsive Ambient Density Vectors + Clash Axis */}
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              style={{ position: 'absolute', inset: 0, opacity: 0.35, pointerEvents: 'none' }}
            >
              {Array.from({ length: 22 }).map((_, i) => {
                const lx = (isVertical ? 80 : 120) + ((i * 73) % Math.max(120, isVertical ? width - 160 : width * 0.36));
                const ly = (isVertical ? 120 : 100) + ((i * 97) % Math.max(120, isVertical ? height * 0.3 : height * 0.65));
                const rx = (isVertical ? 80 : width * 0.56) + ((i * 89) % Math.max(120, isVertical ? width - 160 : width * 0.36));
                const ry = (isVertical ? height * 0.58 : 100) + ((i * 61) % Math.max(120, isVertical ? height * 0.28 : height * 0.65));
                return (
                  <g key={i}>
                    <circle cx={lx} cy={ly} r={6 + (i % 4) * 2.5} fill={palette.accentSecondary} opacity={0.55} />
                    <circle cx={rx} cy={ry} r={6 + ((i + 1) % 4) * 2.5} fill={palette.accent} opacity={0.65} />
                  </g>
                );
              })}
              {isVertical ? (
                <line
                  x1={60}
                  y1={height / 2}
                  x2={width - 60}
                  y2={height / 2}
                  stroke={palette.danger}
                  strokeWidth={4}
                  strokeDasharray="14 10"
                />
              ) : (
                <line
                  x1={width / 2}
                  y1={60}
                  x2={width / 2}
                  y2={height - 60}
                  stroke={palette.danger}
                  strokeWidth={4}
                  strokeDasharray="14 10"
                />
              )}
            </svg>

            {/* Side A */}
            <div
              style={{
                flex: isVertical ? undefined : 1,
                width: isVertical ? '100%' : undefined,
                padding: isVertical ? '26px 32px' : '40px 64px',
                borderRadius: isVertical ? 18 : 0,
                backgroundColor: isVertical ? 'rgba(15, 23, 42, 0.72)' : undefined,
                border: isVertical ? `2px solid ${palette.accentSecondary}` : undefined,
                transform: isVertical
                  ? `translateY(${interpolate(leftRev, [0, 1], [-36, 0])}px)`
                  : `translateX(${interpolate(leftRev, [0, 1], [-60, 0])}px)`,
                opacity: leftRev,
                boxSizing: 'border-box',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 12 }}>
                {leftLogo && (
                  <div
                    style={{
                      display: 'inline-flex',
                      padding: 10,
                      borderRadius: 12,
                      backgroundColor: '#FFFFFF',
                      border: `2px solid ${palette.cardBorder}`,
                    }}
                  >
                    <Img src={staticFile(leftLogo)} style={{ width: isVertical ? 56 : 80, height: isVertical ? 56 : 80, objectFit: 'contain' }} />
                  </div>
                )}
                <div style={{ fontFamily: EDITORIAL_FONTS.editorial, fontSize: isVertical ? 38 : 48, fontWeight: 900, color: palette.ink }}>
                  {leftName}
                </div>
              </div>
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: isVertical ? 82 : 104,
                  lineHeight: 0.94,
                  color: palette.accentSecondary,
                }}
              >
                {leftStat}
              </div>
              <div style={{ marginTop: 14, width: '100%', height: 10, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 6, overflow: 'hidden' }}>
                <div style={{ width: `${barLeft}%`, height: '100%', backgroundColor: palette.accentSecondary }} />
              </div>
            </div>

            {/* Center VS Stamp + Animated Cutout */}
            <div style={{ zIndex: 5, display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
              {centerCutout && (
                <div style={{ marginBottom: 10 }}>
                  <HalftoneCutoutFrame
                    src={staticFile(centerCutout)}
                    width={isVertical ? 220 : 280}
                    height={isVertical ? 220 : 300}
                    delaySec={0.08}
                  />
                </div>
              )}
              <div
                style={{
                  width: isVertical ? 88 : 108,
                  height: isVertical ? 88 : 108,
                  borderRadius: '50%',
                  backgroundColor: palette.danger,
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: isVertical ? 40 : 48,
                  transform: `scale(${vsPop * (isReactionPhase ? 1.09 : 1)})`,
                  boxShadow: '0 14px 32px rgba(220,38,38,0.45)',
                }}
              >
                VS
              </div>
            </div>

            {/* Side B */}
            <div
              style={{
                flex: isVertical ? undefined : 1,
                width: isVertical ? '100%' : undefined,
                padding: isVertical ? '26px 32px' : '40px 64px',
                borderRadius: isVertical ? 18 : 0,
                backgroundColor: isVertical ? 'rgba(15, 23, 42, 0.72)' : undefined,
                border: isVertical ? `2px solid ${palette.accent}` : undefined,
                textAlign: isVertical ? 'left' : 'right',
                transform: isVertical
                  ? `translateY(${interpolate(rightRev, [0, 1], [36, 0])}px)`
                  : `translateX(${interpolate(rightRev, [0, 1], [60, 0])}px)`,
                opacity: rightRev,
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: isVertical ? 'flex-start' : 'flex-end',
                  gap: 18,
                  marginBottom: 12,
                }}
              >
                {rightLogo && (
                  <div
                    style={{
                      display: 'inline-flex',
                      padding: 10,
                      borderRadius: 12,
                      backgroundColor: '#FFFFFF',
                      border: `2px solid ${palette.accent}`,
                    }}
                  >
                    <Img src={staticFile(rightLogo)} style={{ width: isVertical ? 56 : 80, height: isVertical ? 56 : 80, objectFit: 'contain' }} />
                  </div>
                )}
                <div style={{ fontFamily: EDITORIAL_FONTS.editorial, fontSize: isVertical ? 38 : 48, fontWeight: 900, color: palette.ink }}>
                  {rightName}
                </div>
              </div>
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: isVertical ? 82 : 104,
                  lineHeight: 0.94,
                  color: palette.accent,
                }}
              >
                {rightStat}
              </div>
              <div style={{ marginTop: 14, width: '100%', height: 10, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 6, overflow: 'hidden' }}>
                <div style={{ width: `${barRight}%`, height: '100%', backgroundColor: palette.accent }} />
              </div>
            </div>
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
