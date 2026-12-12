import React from 'react';
import { Img, interpolate, staticFile } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useTactileFrame, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const PrintCraft: React.FC<FamilyProps> = ({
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
  const tactile = useTactileFrame(12);
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const cardStyle = getDarkBentoCardStyle(palette);
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);

  const accent =
    variant === 'risograph'
      ? '#FF3B8B'
      : variant === 'gilded-illumination'
      ? '#F59E0B'
      : variant === 'pop-art'
      ? '#FACC15'
      : variant === 'papercut-red'
      ? '#EF4444'
      : palette.accent;

  const shift = Math.sin(tactile * 0.25) * 4;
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
          {/* Halftone / Printmaking Vector Backdrop */}
          <svg width={vpW} height={vpH} viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, opacity: 0.2, pointerEvents: 'none' }}>
            {variant === 'stained-glass'
              ? Array.from({ length: 18 }).map((_, i) => (
                  <polygon
                    key={i}
                    points={`${(i % 6) * 320},${Math.floor(i / 6) * 360} ${(i % 6) * 320 + 320},${Math.floor(i / 6) * 360 + 80} ${(i % 6) * 320 + 240},${Math.floor(i / 6) * 360 + 360}`}
                    fill={i % 3 === 0 ? '#EF4444' : i % 3 === 1 ? '#0284C7' : '#F59E0B'}
                    stroke="#09090B"
                    strokeWidth={8}
                  />
                ))
              : Array.from({ length: 24 }).map((_, i) => (
                  <circle
                    key={i}
                    cx={(i % 8) * 260 + 80}
                    cy={Math.floor(i / 8) * 340 + 160}
                    r={variant === 'pop-art' || variant === 'risograph' ? 68 : 110}
                    fill="none"
                    stroke={i % 2 === 0 ? accent : palette.ink}
                    strokeWidth={variant === 'woodcut' || variant === 'engraving' ? 2.5 : 8}
                    strokeDasharray={variant === 'engraving' ? '6 6' : undefined}
                  />
                ))}
          </svg>

          <div style={{ ...cardStyle, borderRadius: 22, padding: '40px 44px', position: 'relative', zIndex: 4, opacity: rev }}>
            {assets?.logos && assets.logos.length > 0 && (
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                {assets.logos.slice(0, 3).map((l) => (
                  <BrandLogoCard key={l.slug} logoPath={l.path} size={42} />
                ))}
              </div>
            )}
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.editorial,
                fontSize: isVertical ? 60 : 90,
                lineHeight: 0.95,
                fontWeight: 900,
                color: palette.ink,
                textShadow: variant === 'risograph' ? `${shift}px 3px 0 #00B4D8` : undefined,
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
                  color: accent,
                  transform: `translateY(${interpolate(rev, [0, 1], [20, 0])}px)`,
                }}
              >
                {displayText ?? data?.subtitle}
              </div>
            )}
          </div>

          {cutout && (
            <div style={{ ...cardStyle, borderRadius: 22, overflow: 'hidden', height: '100%', maxHeight: 620, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, position: 'relative', zIndex: 4 }}>
              <Img
                src={staticFile(cutout)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: allowCutout !== false && assets?.cutout ? 'contain' : 'cover',
                  borderRadius: 14,
                  filter:
                    variant === 'risograph'
                      ? `drop-shadow(${shift}px 0 0 #00B4D8) drop-shadow(${-shift}px 0 0 #FF3B8B)`
                      : 'grayscale(0.25) contrast(1.2)',
                }}
              />
            </div>
          )}
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
