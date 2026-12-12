import React from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const RetroTape: React.FC<FamilyProps> = ({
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
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const cardStyle = getDarkBentoCardStyle(palette);
  const isCrt = variant === 'ascii-crt';
  const isVhs = variant === 'backrooms';
  const accent = isCrt ? '#22C55E' : isVhs ? '#FACC15' : palette.accent;
  const rev = useWordReveal(displayText ?? heroTitle, 0.25);
  const trackingY = ((frame * 14) % 980) + 40;
  const flicker = 0.94 + ((frame % 5) === 0 ? -0.05 : 0.03);
  const cutout = allowCutout !== false && assets?.cutout ? assets.cutout : assets?.photo;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      shellMode={shellMode ?? 'dark-cinema'}
      heroTitle={heroTitle}
      badgeText={variant.toUpperCase()}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <CameraRig25D zoomPunch={1.025} tiltDeg={0.5}>
        <div
          style={{
            width: '100%',
            height: '100%',
            opacity: flicker,
            position: 'relative',
            padding: `${isVertical ? 76 : 62}px ${padX}px ${bottomSafe}px`,
            boxSizing: 'border-box',
            backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 2px, transparent 2px, transparent 6px)',
            display: 'grid',
            gridTemplateColumns: !isVertical && cutout ? '1.15fr 0.85fr' : '1fr',
            gap: 32,
            alignItems: 'center',
          }}
        >
          {isVhs && (
            <div style={{ position: 'absolute', left: 0, right: 0, top: trackingY, height: 12, backgroundColor: 'rgba(255,255,255,0.12)', pointerEvents: 'none' }} />
          )}

          <div style={{ ...cardStyle, borderRadius: 20, padding: '38px 42px', position: 'relative', zIndex: 4, opacity: rev }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, fontWeight: 800, color: accent }}>
                {isVhs ? `REC • 00:${String(Math.floor(frame / 60)).padStart(2, '0')}` : `CH // ${variant.toUpperCase()}`}
              </div>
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
                fontFamily: isCrt ? EDITORIAL_FONTS.mono : EDITORIAL_FONTS.poster,
                fontSize: isVertical ? 60 : 88,
                lineHeight: 0.96,
                color: palette.ink,
                textTransform: 'uppercase',
                textShadow: isVhs ? '3px 0 0 #EF4444, -3px 0 0 #06B6D4' : undefined,
              }}
            >
              {heroTitle}
            </div>
            {(displayText || data?.subtitle) && (
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 48, fontWeight: 800, color: accent, marginTop: 22 }}>
                {displayText ?? data?.subtitle}
              </div>
            )}
          </div>

          {cutout && (
            <div style={{ ...cardStyle, borderRadius: 20, overflow: 'hidden', height: '100%', maxHeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18 }}>
              <Img
                src={staticFile(cutout)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: allowCutout !== false && assets?.cutout ? 'contain' : 'cover',
                  borderRadius: 12,
                  filter: isCrt
                    ? 'grayscale(1) sepia(1) hue-rotate(85deg) contrast(1.4)'
                    : 'grayscale(0.7) contrast(1.3)',
                }}
              />
            </div>
          )}
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
