import React, { useMemo } from 'react';
import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useTactileFrame, useWordReveal } from '../SceneShell';
import { hashStr, mulberry32, type FamilyProps } from './familyUtils';

const VARIANT_PALETTES: Record<string, { strokes: string[] }> = {
  'crayon-book': { strokes: ['#F59E0B', '#EF4444', '#38BDF8', '#10B981'] },
  watercolor: { strokes: ['#38BDF8', '#2DD4BF', '#F59E0B', '#818CF8'] },
  impasto: { strokes: ['#D97757', '#F59E0B', '#E11D48', '#38BDF8'] },
  'urban-sketch': { strokes: ['#94A3B8', '#F59E0B', '#38BDF8', '#34D399'] },
  'colored-pencil': { strokes: ['#EF4444', '#38BDF8', '#10B981', '#FACC15'] },
};

export const CanvasArt: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  shellMode,
  allowCutout,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const tactile = useTactileFrame(12);
  const { durationInFrames } = useVideoConfig();
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const cardStyle = getDarkBentoCardStyle(palette);
  const spec = VARIANT_PALETTES[variant] ?? VARIANT_PALETTES.watercolor;
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);

  const strokes = useMemo(() => {
    const rng = mulberry32(hashStr(`${variant}-${heroTitle}`));
    return Array.from({ length: 42 }).map((_, i) => ({
      x: rng() * 1920,
      y: rng() * 900,
      w: 140 + rng() * 340,
      h: variant === 'impasto' ? 42 + rng() * 54 : variant === 'watercolor' ? 110 + rng() * 180 : 18 + rng() * 28,
      ang: (rng() - 0.5) * 40,
      col: spec.strokes[i % spec.strokes.length],
      op: variant === 'watercolor' ? 0.22 + rng() * 0.22 : variant === 'impasto' ? 0.82 : 0.65,
      delay: i * 0.9,
    }));
  }, [variant, heroTitle, spec]);

  const cutout = allowCutout !== false && assets?.cutout ? assets.cutout : assets?.photo;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      shellMode={shellMode ?? 'dark-cinema'}
      heroTitle={heroTitle}
      badgeText={variant.replace(/-/g, ' ').toUpperCase()}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <CameraRig25D zoomPunch={1.03} tiltDeg={0.6}>
        <div
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            padding: `${isVertical ? 76 : 62}px ${padX}px ${bottomSafe}px`,
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: !isVertical && cutout ? '1.15fr 0.85fr' : '1fr',
            gap: 36,
            alignItems: 'center',
          }}
        >
          {/* Procedural Painterly Backdrop */}
          <svg width={vpW} height={vpH} viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, opacity: 0.24, pointerEvents: 'none' }}>
            {strokes.map((s, idx) => {
              const p = interpolate(frame, [s.delay, s.delay + 18], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return variant === 'watercolor' ? (
                <ellipse
                  key={idx}
                  cx={s.x}
                  cy={s.y}
                  rx={(s.w * 0.6) * p}
                  ry={(s.h * 0.6) * p}
                  fill={s.col}
                  opacity={s.op * p}
                />
              ) : (
                <rect
                  key={idx}
                  x={s.x - s.w / 2}
                  y={s.y - s.h / 2}
                  width={s.w * p}
                  height={s.h}
                  rx={variant === 'impasto' ? 4 : 18}
                  fill={s.col}
                  opacity={s.op}
                  transform={`rotate(${s.ang} ${s.x} ${s.y})`}
                />
              );
            })}
          </svg>

          <div
            style={{
              ...cardStyle,
              borderRadius: 22,
              padding: '40px 44px',
              position: 'relative',
              zIndex: 4,
              opacity: rev,
              transform: `translateY(${interpolate(rev, [0, 1], [24, 0])}px)`,
            }}
          >
            {assets?.logos && assets.logos.length > 0 && (
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                {assets.logos.slice(0, 3).map((l) => (
                  <BrandLogoCard key={l.slug} logoPath={l.path} size={40} />
                ))}
              </div>
            )}
            <div
              style={{
                fontFamily: variant === 'crayon-book' ? EDITORIAL_FONTS.hand : EDITORIAL_FONTS.editorial,
                fontSize: isVertical ? 60 : 92,
                lineHeight: 0.96,
                fontWeight: 900,
                color: palette.ink,
                textTransform: 'uppercase',
              }}
            >
              {heroTitle}
            </div>
            {(displayText || data?.subtitle) && (
              <div
                style={{
                  marginTop: 24,
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: 60,
                  color: spec.strokes[0],
                }}
              >
                {displayText ?? data?.subtitle}
              </div>
            )}
          </div>

          {cutout && (
            <div style={{ ...cardStyle, borderRadius: 22, overflow: 'hidden', height: '100%', maxHeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, position: 'relative', zIndex: 4 }}>
              <Img
                src={staticFile(cutout)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: allowCutout !== false && assets?.cutout ? 'contain' : 'cover',
                  borderRadius: 14,
                  transform: `rotate(${Math.sin(tactile * 0.1) * 1.1}deg)`,
                  filter: 'contrast(1.12) saturate(1.18)',
                }}
              />
            </div>
          )}

          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              height: 5,
              width: `${interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 100])}%`,
              backgroundColor: palette.accent,
            }}
          />
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
