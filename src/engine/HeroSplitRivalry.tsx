import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig25D, useMicroBeat } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ResolvedLogo, ShellMode, ZoneMode } from '../types';
import { SceneShell, useTactileFrame, useWordReveal } from './SceneShell';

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
  const tactile = useTactileFrame(12);
  const { fps } = useVideoConfig();
  const { isReactionPhase } = useMicroBeat(2.0);
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'rivalry')];

  const leftName = data?.leftName ?? 'INCUMBENT';
  const leftStat = data?.leftStat ?? '$22B PEAK';
  const rightName = data?.rightName ?? 'CHALLENGER';
  const rightStat = data?.rightStat ?? 'PROFITABLE';

  const leftRev = useWordReveal(leftStat, 0.3);
  const rightRev = useWordReveal(rightStat, 0.75);
  const vsPop = spring({ frame: Math.max(0, frame - 12), fps, config: { damping: 10, stiffness: 180 } });

  const leftLogo = resolveSideLogo(assets?.logos, leftName, data?.leftLogoSlug, 0);
  const rightLogo = resolveSideLogo(assets?.logos, rightName, data?.rightLogoSlug, 1);
  // Prevent generic object cutouts from cluttering VS center divider unless explicitly enabled
  const centerCutout = allowCutout === true ? assets?.cutout : undefined;

  return (
    <SceneShell
      style="rivalry"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText="RIVALRY MAP"
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <CameraRig25D zoomPunch={1.04} tiltDeg={0.7}>
        <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'center' }}>
          {/* Full-Bleed Map-Dot Density Backdrop */}
          <svg width={1920} height={820} viewBox="0 0 1920 820" style={{ position: 'absolute', inset: 0, opacity: 0.45 }}>
            {Array.from({ length: 28 }).map((_, i) => {
              const lx = 140 + ((i * 73) % 720);
              const ly = 120 + ((i * 97) % 560);
              const rx = 1060 + ((i * 89) % 720);
              const ry = 120 + ((i * 61) % 560);
              return (
                <g key={i}>
                  <circle cx={lx} cy={ly} r={8 + (i % 4) * 3} fill={palette.accentSecondary} opacity={0.55} />
                  <circle cx={rx} cy={ry} r={8 + ((i + 1) % 4) * 3} fill={palette.accent} opacity={0.65} />
                </g>
              );
            })}
            <line x1={960} y1={40} x2={960} y2={780} stroke={palette.danger} strokeWidth={4} strokeDasharray="14 10" />
          </svg>

          {/* Left Side */}
          <div
            style={{
              flex: 1,
              padding: '40px 80px',
              transform: `translateX(${interpolate(leftRev, [0, 1], [-60, 0])}px)`,
              opacity: leftRev,
            }}
          >
            {leftLogo && (
              <div
                style={{
                  display: 'inline-flex',
                  padding: 14,
                  borderRadius: 16,
                  backgroundColor: '#FFFFFF',
                  border: `2px solid ${palette.cardBorder}`,
                  boxShadow: '0 10px 26px rgba(15, 23, 42, 0.10)',
                  marginBottom: 20,
                }}
              >
                <Img src={staticFile(leftLogo)} style={{ width: 92, height: 92, objectFit: 'contain' }} />
              </div>
            )}
            <div style={{ fontFamily: EDITORIAL_FONTS.editorial, fontSize: 50, fontWeight: 900, color: palette.ink }}>
              {leftName}
            </div>
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: 112,
                lineHeight: 0.94,
                color: palette.accentSecondary,
                marginTop: 12,
              }}
            >
              {leftStat}
            </div>
          </div>

          {/* Center VS Stamp (plus optional explicit cutout) */}
          <div style={{ zIndex: 5, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {centerCutout && (
              <Img
                src={staticFile(centerCutout)}
                style={{
                  width: 300,
                  height: 340,
                  objectFit: 'contain',
                  transform: `rotate(${Math.sin(tactile * 0.12) * 1.4}deg)`,
                  filter: 'drop-shadow(0 20px 32px rgba(17,24,39,0.35))',
                  marginBottom: 14,
                }}
              />
            )}
            <div
              style={{
                width: 108,
                height: 108,
                borderRadius: '50%',
                backgroundColor: palette.danger,
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: 48,
                transform: `scale(${vsPop * (isReactionPhase ? 1.08 : 1)})`,
                boxShadow: '0 14px 32px rgba(220,38,38,0.45)',
              }}
            >
              VS
            </div>
          </div>

          {/* Right Side */}
          <div
            style={{
              flex: 1,
              padding: '40px 80px',
              textAlign: 'right',
              transform: `translateX(${interpolate(rightRev, [0, 1], [60, 0])}px)`,
              opacity: rightRev,
            }}
          >
            {rightLogo && (
              <div
                style={{
                  display: 'inline-flex',
                  padding: 14,
                  borderRadius: 16,
                  backgroundColor: '#FFFFFF',
                  border: `2px solid ${palette.accent}`,
                  boxShadow: '0 10px 26px rgba(15, 23, 42, 0.12)',
                  marginBottom: 20,
                  marginLeft: 'auto',
                }}
              >
                <Img src={staticFile(rightLogo)} style={{ width: 92, height: 92, objectFit: 'contain' }} />
              </div>
            )}
            <div style={{ fontFamily: EDITORIAL_FONTS.editorial, fontSize: 50, fontWeight: 900, color: palette.ink }}>
              {rightName}
            </div>
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: 112,
                lineHeight: 0.94,
                color: palette.accent,
                marginTop: 12,
              }}
            >
              {rightStat}
            </div>
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
