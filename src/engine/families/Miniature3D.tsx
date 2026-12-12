import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

interface PillarItem {
  label: string;
  value: number;
}

const PillarColumn3D: React.FC<{
  item: PillarItem;
  index: number;
  maxVal: number;
  color: string;
  ink: string;
  rounded: number;
}> = ({ item, index, maxVal, color, ink, rounded }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rev = useWordReveal(item.label, 0.2 + index * 0.18);
  const grow = spring({ frame: Math.max(0, frame - (4 + index * 6)), fps, config: { damping: 14, stiffness: 120 } });
  const h = Math.max(64, (item.value / maxVal) * 380 * Math.max(0.25, grow));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: rev }}>
      <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 24, fontWeight: 800, color }}>
        {item.value}
      </div>
      <div
        style={{
          width: 112,
          height: h,
          background: `linear-gradient(180deg, ${color} 0%, rgba(15, 23, 42, 0.92) 100%)`,
          border: `2px solid ${color}`,
          borderRadius: rounded,
          boxShadow: `0 18px 36px rgba(0, 0, 0, 0.45)`,
        }}
      />
      <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 16, fontWeight: 700, color: ink }}>
        {item.label}
      </div>
    </div>
  );
};

export const Miniature3D: React.FC<FamilyProps> = ({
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
  const { durationInFrames } = useVideoConfig();
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);
  const rot = interpolate(frame, [0, Math.max(1, durationInFrames)], [-5, 5]);
  const cols = [palette.danger, palette.accent, palette.accentSecondary, palette.emerald];

  const items: PillarItem[] = Array.isArray(data?.items) && data.items.length > 0
    ? data.items.map((x: any, idx: number) => ({
        label: String(x.label ?? `T${idx + 1}`),
        value: Number(x.value ?? 50),
      }))
    : [
        { label: 'PHASE 1', value: 40 },
        { label: 'PHASE 2', value: 68 },
        { label: 'PHASE 3', value: 55 },
        { label: 'SCALE', value: 92 },
      ];
  const maxVal = Math.max(...items.map((x) => x.value), 1);
  const rounded = variant === 'brick-toy' ? 4 : variant === 'pip-simulation' ? 56 : 14;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      shellMode={shellMode ?? 'dark-cinema'}
      heroTitle={heroTitle}
      badgeText={`3D // ${variant.toUpperCase()}`}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <CameraRig25D zoomPunch={1.03} tiltDeg={0.7}>
        <div
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            padding: `${isVertical ? 76 : 62}px ${padX}px ${bottomSafe}px`,
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: isVertical ? '1fr' : '1fr 1fr',
            gap: 40,
            alignItems: 'center',
            perspective: 1400,
          }}
        >
          <div style={{ opacity: rev }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 18, fontWeight: 800, color: palette.accent, letterSpacing: 4 }}>
                MODEL // {variant.toUpperCase()}
              </span>
              {assets?.logos && assets.logos.length > 0 && (
                <div style={{ display: 'flex', gap: 8 }}>
                  {assets.logos.slice(0, 2).map((l) => (
                    <BrandLogoCard key={l.slug} logoPath={l.path} size={38} />
                  ))}
                </div>
              )}
            </div>
            <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: isVertical ? 60 : 88, lineHeight: 0.95, color: palette.ink, textTransform: 'uppercase' }}>
              {heroTitle}
            </div>
            {(displayText || data?.metric) && (
              <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 56, color: palette.accentSecondary, marginTop: 20 }}>
                {displayText ?? data?.metric}
              </div>
            )}
          </div>

          {/* 3D Isometric Data Pillars */}
          <div
            style={{
              display: 'flex',
              gap: 26,
              alignItems: 'flex-end',
              justifyContent: 'center',
              transform: `rotateX(12deg) rotateY(${rot}deg)`,
            }}
          >
            {items.slice(0, 4).map((it, i) => (
              <PillarColumn3D
                key={i}
                item={it}
                index={i}
                maxVal={maxVal}
                color={cols[i % cols.length]}
                ink={palette.ink}
                rounded={rounded}
              />
            ))}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
