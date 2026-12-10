import React, { useMemo } from 'react';
import {
  Easing,
  Img,
  interpolate,
  staticFile,
} from 'remotion';
import rough from 'roughjs';
import type { Beat25DVox, ReactionMood, ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { BrandLogoCard, CameraRig25D, TornPaperCutout, useMicroBeat } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import { SceneShell, useBeatGridPulse, useTactileFrame, useWordReveal } from './SceneShell';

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

export const Hero25DVox: React.FC<Hero25DVoxProps> = ({
  data,
  heroTitle,
  zone,
  shellMode,
  allowCutout,
  assets,
  sourceCitation,
}) => {
  const tactile = useTactileFrame(12);
  const beatPulse = useBeatGridPulse();
  const { isCutoutPhase } = useMicroBeat(1.8);
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, '2.5d')];

  const highlightReveal = useWordReveal(data.highlightText ?? data.headline, 0.55);

  const markerPaths = useMemo(() => {
    const gen = rough.generator();
    const rect = gen.rectangle(6, 8, 660, 62, {
      seed: 42,
      roughness: 1.8,
      fill: 'rgba(250, 204, 21, 0.58)',
      fillStyle: 'hachure',
      hachureAngle: -10,
      hachureGap: 5,
      stroke: '#DC2626',
      strokeWidth: 2.5,
    });
    return gen.toPaths(rect);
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
      <CameraRig25D zoomPunch={1.05} tiltDeg={0.9}>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 48,
          }}
        >
          {/* Left: Single Focal Editorial Hammer Headline + Marker Highlight */}
          <div style={{ flex: 1.15 }}>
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
                fontSize: 96,
                lineHeight: 0.96,
                fontWeight: 900,
                margin: '0 0 26px',
                color: palette.ink,
                textTransform: 'uppercase',
              }}
            >
              {data.headline}
            </h1>

            {data.highlightText && (
              <div style={{ position: 'relative', display: 'inline-block', marginBottom: 20 }}>
                <svg
                  width={680}
                  height={78}
                  viewBox="0 0 680 78"
                  style={{
                    position: 'absolute',
                    left: -8,
                    top: -6,
                    pointerEvents: 'none',
                    clipPath: `inset(0 ${Math.round((1 - markerProgress) * 100)}% 0 0)`,
                  }}
                >
                  {markerPaths.map((p, i) => (
                    <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill={p.fill ?? 'none'} />
                  ))}
                </svg>
                <span
                  style={{
                    position: 'relative',
                    fontFamily: EDITORIAL_FONTS.editorial,
                    fontSize: 44,
                    fontWeight: 900,
                    color: '#111827',
                    padding: '6px 14px',
                  }}
                >
                  {data.highlightText}
                </span>
              </div>
            )}

            {showSubtext && (
              <p style={{ fontSize: 28, lineHeight: 1.38, color: palette.mutedInk, margin: 0, fontWeight: 700 }}>
                {data.subtext}
              </p>
            )}
          </div>

          {/* Right: Transparent rembg Torn-Paper Cutout (or Photo Fallback) */}
          <div
            style={{
              flex: 0.85,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              transform: `scale(${isCutoutPhase ? 1.03 : 1})`,
            }}
          >
            {useCutout && assets?.cutout ? (
              <Img
                src={staticFile(assets.cutout)}
                style={{
                  width: 660,
                  height: 520,
                  objectFit: 'contain',
                  transform: `translateY(${Math.cos(tactile * 0.11) * 4}px) rotate(${
                    -1.5 + Math.sin(tactile * 0.14) * 0.6
                  }deg) scale(${1 + beatPulse * 0.03})`,
                  filter: 'drop-shadow(0 26px 40px rgba(17, 24, 39, 0.34))',
                }}
              />
            ) : assets?.photo ? (
              <TornPaperCutout
                src={staticFile(assets.photo)}
                width={660}
                height={470}
                delaySec={0.2}
                tiltDeg={-1.8}
              />
            ) : null}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
