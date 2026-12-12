import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useTactileFrame, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const ArcadeGame: React.FC<FamilyProps> = ({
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
  const tactile = useTactileFrame(12);
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const cardStyle = getDarkBentoCardStyle(palette);
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);
  const score = Math.floor(interpolate(frame, [0, 90], [100, 9999], { extrapolateRight: 'clamp' }));
  const neon = variant === 'game-show' ? '#F59E0B' : palette.accentSecondary;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      shellMode={shellMode ?? 'dark-cinema'}
      heroTitle={heroTitle}
      badgeText={`ARCADE // ${variant.toUpperCase()}`}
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
            padding: `${isVertical ? 76 : 62}px ${padX}px ${bottomSafe}px`,
            boxSizing: 'border-box',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: EDITORIAL_FONTS.mono, fontSize: 26, fontWeight: 800, color: neon }}>
            <span>1UP // {variant.toUpperCase()}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {assets?.logos && assets.logos.slice(0, 2).map((l) => <BrandLogoCard key={l.slug} logoPath={l.path} size={38} />)}
              <span>SCORE {String(score).padStart(6, '0')}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            {Array.from({ length: 14 }).map((_, i) => (
              <div
                key={i}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 6,
                  backgroundColor: i < ((Math.floor(tactile / 5) % 14) + 1) ? neon : 'rgba(148,163,184,0.18)',
                }}
              />
            ))}
          </div>

          <div style={{ ...cardStyle, borderRadius: 22, padding: '38px 44px', opacity: rev }}>
            <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: isVertical ? 60 : 96, lineHeight: 0.94, color: palette.ink, textTransform: 'uppercase' }}>
              {heroTitle}
            </div>
            {(displayText || data?.subtitle) && (
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 52, fontWeight: 800, color: '#FACC15', marginTop: 22 }}>
                {displayText ?? data?.subtitle}
              </div>
            )}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
