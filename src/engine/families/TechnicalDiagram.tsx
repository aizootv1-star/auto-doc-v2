import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

interface CadSpec {
  label: string;
  value: string;
}

const CadLayerCard: React.FC<{
  spec: CadSpec;
  index: number;
  accent: string;
  ink: string;
  mutedInk: string;
  explodePx: number;
  cardStyle: { background: string; border: string; boxShadow: string };
}> = ({ spec, index, accent, ink, mutedInk, explodePx, cardStyle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rev = useWordReveal(spec.value, 0.28 + index * 0.22);
  const pop = spring({ frame: Math.max(0, frame - (8 + index * 7)), fps, config: { damping: 14, stiffness: 135 } });
  const k = Math.max(rev, pop * 0.45);

  return (
    <div
      style={{
        ...cardStyle,
        borderLeft: `8px solid ${index === 0 ? accent : '#38BDF8'}`,
        borderRadius: 16,
        padding: '22px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        opacity: k,
        transform: `translateY(${(index - 1) * explodePx * 0.25 + interpolate(k, [0, 1], [18, 0])}px)`,
      }}
    >
      <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 18, fontWeight: 700, color: mutedInk }}>
        {spec.label}
      </span>
      <span style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 48, color: index === 0 ? accent : ink }}>
        {spec.value}
      </span>
    </div>
  );
};

export const TechnicalDiagram: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  shellMode,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const cardStyle = getDarkBentoCardStyle(palette);
  const lineCol = palette.accent;
  const draw = interpolate(frame, [4, 46], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const explodeOffset =
    variant === 'teardown'
      ? interpolate(frame, [10, 50], [0, 48], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 0;
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);

  const specs: CadSpec[] = Array.isArray(data?.specs) && data.specs.length > 0
    ? data.specs
    : [
        { label: 'LAYER 01', value: 'CORE PROTOCOL' },
        { label: 'LAYER 02', value: 'SETTLEMENT BUS' },
        { label: 'LAYER 03', value: 'SECURITY LEDGER' },
      ];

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
      <CameraRig25D zoomPunch={1.025} tiltDeg={0.6}>
        <div
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            padding: `${isVertical ? 76 : 62}px ${padX}px ${bottomSafe}px`,
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: isVertical ? '1fr' : '1.05fr 0.95fr',
            gap: 36,
            alignItems: 'center',
          }}
        >
          {/* Subtle CAD Schematic Vector Background */}
          <svg width={vpW} height={vpH} viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, opacity: 0.24, pointerEvents: 'none' }}>
            <path
              d="M 160 200 L 1760 200 M 160 880 L 1760 880 M 960 120 L 960 960"
              stroke={lineCol}
              strokeWidth={1.5}
              strokeDasharray="10 10"
            />
            <circle
              cx={1400}
              cy={540}
              r={260}
              fill="none"
              stroke={lineCol}
              strokeWidth={2.5}
              strokeDasharray={1700}
              strokeDashoffset={1700 * (1 - draw)}
            />
          </svg>

          {/* Left Hero + Display Stat */}
          <div style={{ position: 'relative', zIndex: 4, opacity: rev }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
              <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 18, fontWeight: 800, color: lineCol, letterSpacing: 4 }}>
                SPECIFICATION // {variant.toUpperCase()}
              </span>
              {assets?.logos && assets.logos.length > 0 && (
                <div style={{ display: 'flex', gap: 8 }}>
                  {assets.logos.slice(0, 2).map((l) => (
                    <BrandLogoCard key={l.slug} logoPath={l.path} size={38} />
                  ))}
                </div>
              )}
            </div>
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: isVertical ? 60 : 88,
                lineHeight: 0.95,
                color: palette.ink,
                textTransform: 'uppercase',
              }}
            >
              {heroTitle}
            </div>
            {displayText && (
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 50, fontWeight: 800, color: palette.accentSecondary, marginTop: 22 }}>
                {displayText}
              </div>
            )}
          </div>

          {/* Right Stacked Dark Glass Architecture Layers */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, position: 'relative', zIndex: 4 }}>
            {specs.slice(0, 4).map((sp, i) => (
              <CadLayerCard
                key={i}
                spec={sp}
                index={i}
                accent={lineCol}
                ink={palette.ink}
                mutedInk={palette.mutedInk}
                explodePx={explodeOffset}
                cardStyle={cardStyle}
              />
            ))}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
