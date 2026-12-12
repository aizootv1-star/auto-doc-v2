import React, { useMemo } from 'react';
import {
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import rough from 'roughjs';
import type { Beat25DVox, ReactionMood, ResolvedAssets, ShellMode, ZoneMode } from '../types';
import {
  BrandLogoCard,
  CameraRig25D,
  HalftoneCutoutFrame,
  MapPinRadar,
  SplitFlapOdometer,
  TornPaperCutout,
  useMicroBeat,
} from '../presets/MotionPrimitives';
import { useChannelId } from '../theme/channelThemes';
import { EDITORIAL_FONTS, resolveChannelAwarePalette } from '../theme/editorialTheme';
import { resolveShellMode, SceneShell, useBeatGridPulse, useWordReveal } from './SceneShell';

interface Hero25DVoxProps {
  data: Beat25DVox;
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
  sourceCitation?: string;
}

const HOT_RED = '#D62E1F';
const MUSTARD = '#D9A441';

export const Hero25DVox: React.FC<Hero25DVoxProps> = ({
  data,
  heroTitle,
  zone,
  shellMode,
  allowCutout,
  assets,
  sourceCitation,
}) => {
  const frame = useCurrentFrame();
  const beatPulse = useBeatGridPulse();
  const { isCutoutPhase } = useMicroBeat(1.8);
  const channel = useChannelId();
  const resolvedShell = resolveShellMode(shellMode, '2.5d');
  const palette = resolveChannelAwarePalette(channel, zone, '2.5d', resolvedShell);

  const highlightReveal = useWordReveal(data.highlightText ?? data.headline, 0.55);
  const statReveal = useWordReveal(
    data.statTarget !== undefined ? String(data.statTarget) : data.headline,
    0.35
  );

  // Optical blur-to-focus entrance for the editorial focal headline
  const titleBlur = interpolate(frame, [0, 14], [4, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const titleOpacity = interpolate(frame, [0, 12], [0.15, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // MG-VOXSTAGE marker highlight wash + hot-red chisel-brush underline sweep
  const { washPaths, underlinePaths } = useMemo(() => {
    const gen = rough.generator();
    const wash = gen.rectangle(4, 6, 650, 56, {
      seed: 42,
      roughness: 1.6,
      fill: 'rgba(217, 164, 65, 0.52)',
      fillStyle: 'hachure',
      hachureAngle: -8,
      hachureGap: 5,
      stroke: 'none',
    });
    const brushLine = gen.line(8, 68, 654, 66, {
      seed: 19,
      roughness: 1.9,
      stroke: HOT_RED,
      strokeWidth: 5,
    });
    return {
      washPaths: gen.toPaths(wash),
      underlinePaths: gen.toPaths(brushLine),
    };
  }, []);

  const markerProgress = interpolate(highlightReveal, [0, 1], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const useCutout = allowCutout !== false && Boolean(assets?.cutout);
  const showSubtext =
    Boolean(data.subtext) &&
    data.subtext?.trim().toLowerCase() !== data.highlightText?.trim().toLowerCase();

  return (
    <SceneShell
      style="2.5d"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText={data.tag ?? 'CASE AUDIT'}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
    >
      <CameraRig25D zoomPunch={1.04} tiltDeg={0.85}>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 48,
            padding: '0 24px',
            boxSizing: 'border-box',
            position: 'relative',
          }}
        >
          {/* Left: Single Focal Editorial Headline + Brush Highlight + Optional Split-Flap Odometer */}
          <div
            style={{
              flex: 1.15,
              minWidth: 0,
              opacity: titleOpacity,
              filter: titleBlur > 0.05 ? `blur(${titleBlur.toFixed(2)}px)` : undefined,
            }}
          >
            {assets?.logos && assets.logos.length > 0 && (
              <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
                {assets.logos.slice(0, 3).map((l) => (
                  <BrandLogoCard key={l.slug} logoPath={l.path} size={52} />
                ))}
              </div>
            )}

            <h1
              style={{
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: 82,
                lineHeight: 0.98,
                fontWeight: 900,
                margin: '0 0 24px',
                color: palette.ink,
                textTransform: 'uppercase',
                letterSpacing: '0.01em',
              }}
            >
              {data.headline}
            </h1>

            {data.highlightText && (
              <div style={{ position: 'relative', display: 'inline-block', marginBottom: 22 }}>
                <svg
                  width={664}
                  height={78}
                  viewBox="0 0 664 78"
                  style={{
                    position: 'absolute',
                    left: -6,
                    top: -4,
                    pointerEvents: 'none',
                    clipPath: `inset(0 ${Math.round((1 - markerProgress) * 100)}% 0 0)`,
                  }}
                >
                  {washPaths.map((p, i) => (
                    <path key={`w-${i}`} d={p.d} stroke="none" fill={p.fill ?? 'none'} />
                  ))}
                  {underlinePaths.map((p, i) => (
                    <path key={`u-${i}`} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill="none" />
                  ))}
                </svg>
                <span
                  style={{
                    position: 'relative',
                    fontFamily: EDITORIAL_FONTS.editorial,
                    fontSize: 42,
                    fontWeight: 900,
                    color: palette.isDark ? '#F8FAFC' : '#1A1A1A',
                    padding: '6px 14px',
                    textShadow: palette.isDark ? '0 2px 10px rgba(0,0,0,0.65)' : undefined,
                  }}
                >
                  {data.highlightText}
                </span>
              </div>
            )}

            {data.statTarget !== undefined && (
              <div style={{ marginTop: 8, marginBottom: 18 }}>
                <SplitFlapOdometer
                  value={data.statTarget}
                  from={data.statFrom ?? 0}
                  prefix={data.statPrefix ?? ''}
                  suffix={data.statSuffix ?? ''}
                  label={data.statLabel ?? 'VERIFIED METRIC'}
                  progress={statReveal}
                />
              </div>
            )}

            {showSubtext && (
              <p style={{ fontSize: 27, lineHeight: 1.38, color: palette.mutedInk, margin: 0, fontWeight: 700 }}>
                {data.subtext}
              </p>
            )}
          </div>

          {/* Right: MG-VOXSTAGE White-Keyline + Offset Hot-Red Halftone Cutout / Torn Photo / Pin Drop */}
          <div
            style={{
              flex: 0.85,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              position: 'relative',
              transform: `scale(${isCutoutPhase ? 1.03 : 1})`,
            }}
          >
            {useCutout && assets?.cutout ? (
              <HalftoneCutoutFrame
                src={staticFile(assets.cutout)}
                width={660}
                height={520}
                pulseScale={1 + beatPulse * 0.03}
                accentColor={HOT_RED}
              />
            ) : assets?.photo ? (
              <TornPaperCutout
                src={staticFile(assets.photo)}
                width={660}
                height={470}
                delaySec={0.2}
                tiltDeg={-1.8}
                grayscale={palette.mode === 'paper'}
              />
            ) : null}

            {(data.variant === 'pin-drop' || data.pinLabel) && (
              <div style={{ position: 'absolute', right: 32, top: 24, zIndex: 5 }}>
                <MapPinRadar label={data.pinLabel} color={HOT_RED} />
              </div>
            )}
          </div>

          {/* Optional Archival Fig Caption Tag (bottom-left, zero hex leaks) */}
          {data.figCaption && (
            <div
              style={{
                position: 'absolute',
                left: 24,
                bottom: 12,
                backgroundColor: MUSTARD,
                color: '#1A1A1A',
                fontFamily: EDITORIAL_FONTS.mono,
                fontSize: 16,
                fontWeight: 800,
                padding: '6px 14px',
                borderRadius: 4,
                border: '2px solid #1A1A1A',
                boxShadow: '0 8px 18px rgba(0,0,0,0.24)',
              }}
            >
              {data.figCaption}
            </div>
          )}
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
