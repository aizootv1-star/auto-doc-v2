import React, { useMemo } from 'react';
import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../../theme/editorialTheme';
import { SceneShell, useTactileFrame, useWordReveal } from '../SceneShell';
import { hashStr, mulberry32, type FamilyProps } from './familyUtils';

const VARIANT_PALETTES: Record<string, { bg: string; strokes: string[]; ink: string }> = {
  'crayon-book': { bg: '#FFFDF5', strokes: ['#F59E0B', '#EF4444', '#3B82F6', '#10B981'], ink: '#1F2937' },
  watercolor: { bg: '#FAF7F0', strokes: ['#0284C7', '#0D9488', '#D97706', '#6366F1'], ink: '#0F172A' },
  impasto: { bg: '#1E1B18', strokes: ['#D97757', '#F59E0B', '#E11D48', '#38BDF8'], ink: '#FAF7EF' },
  'urban-sketch': { bg: '#F7F3E9', strokes: ['#334155', '#D97706', '#0EA5E9', '#475569'], ink: '#111827' },
  'colored-pencil': { bg: '#FFFBF2', strokes: ['#DC2626', '#2563EB', '#16A34A', '#CA8A04'], ink: '#1E293B' },
};

export const CanvasArt: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const tactile = useTactileFrame(12);
  const { durationInFrames } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, variant)];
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

  const cutout = assets?.cutout ?? assets?.photo;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      heroTitle={heroTitle}
      badgeText={variant.replace(/-/g, ' ').toUpperCase()}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', position: 'relative', backgroundColor: spec.bg }}>
        {/* Procedural Painterly Backdrop */}
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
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

        {cutout && (
          <Img
            src={staticFile(cutout)}
            style={{
              position: 'absolute',
              right: 90,
              top: 120,
              width: 620,
              height: 580,
              objectFit: assets?.cutout ? 'contain' : 'cover',
              borderRadius: assets?.cutout ? 0 : 12,
              transform: `rotate(${Math.sin(tactile * 0.1) * 1.1}deg)`,
              filter: 'contrast(1.12) saturate(1.18) drop-shadow(0 24px 36px rgba(0,0,0,0.32))',
            }}
          />
        )}

        <div
          style={{
            position: 'absolute',
            left: 84,
            top: 150,
            maxWidth: cutout ? 960 : 1620,
            opacity: rev,
            transform: `translateY(${interpolate(rev, [0, 1], [32, 0])}px)`,
          }}
        >
          <div
            style={{
              fontFamily: variant === 'crayon-book' ? EDITORIAL_FONTS.hand : EDITORIAL_FONTS.editorial,
              fontSize: 104,
              lineHeight: 0.96,
              fontWeight: 900,
              color: spec.ink,
              textTransform: 'uppercase',
            }}
          >
            {heroTitle}
          </div>
          {(displayText || data?.subtitle) && (
            <div
              style={{
                marginTop: 28,
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: 64,
                color: spec.strokes[0],
              }}
            >
              {displayText ?? data?.subtitle}
            </div>
          )}
        </div>
        <div
          style={{
            position: 'absolute',
            left: 0,
            bottom: 0,
            height: 6,
            width: `${interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 100])}%`,
            backgroundColor: palette.accent,
          }}
        />
      </div>
    </SceneShell>
  );
};
