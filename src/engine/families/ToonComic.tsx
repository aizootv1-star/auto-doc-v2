import React from 'react';
import { Img, staticFile } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useTactileFrame, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const ToonComic: React.FC<FamilyProps> = ({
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
  const rev = useWordReveal(displayText ?? heroTitle, 0.25);
  const isManga = variant === 'manga-panels';
  const accent = isManga ? palette.ink : palette.danger;
  const bob = Math.sin(tactile * 0.16) * 6;
  const cutout = allowCutout !== false && assets?.cutout ? assets.cutout : assets?.photo;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      shellMode={shellMode ?? 'dark-cinema'}
      heroTitle={heroTitle}
      badgeText={`COMIC // ${variant.toUpperCase()}`}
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
            position: 'relative',
            padding: `${isVertical ? 76 : 62}px ${padX}px ${bottomSafe}px`,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              gridTemplateColumns: isVertical ? '1fr' : '1.2fr 0.8fr',
              gap: 28,
            }}
          >
            <div
              style={{
                ...cardStyle,
                border: `4px solid ${accent}`,
                borderRadius: 16,
                padding: '40px 44px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                opacity: rev,
              }}
            >
              {assets?.logos && assets.logos.length > 0 && (
                <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                  {assets.logos.slice(0, 3).map((l) => (
                    <BrandLogoCard key={l.slug} logoPath={l.path} size={40} />
                  ))}
                </div>
              )}
              <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: isVertical ? 60 : 92, lineHeight: 0.94, color: palette.ink, textTransform: 'uppercase' }}>
                {heroTitle}
              </div>
              {(displayText || data?.caption) && (
                <div
                  style={{
                    marginTop: 26,
                    padding: '12px 22px',
                    backgroundColor: '#FACC15',
                    border: '3px solid #111827',
                    borderRadius: 10,
                    fontFamily: EDITORIAL_FONTS.poster,
                    fontSize: 50,
                    color: '#111827',
                    alignSelf: 'flex-start',
                  }}
                >
                  {displayText ?? data?.caption}
                </div>
              )}
            </div>

            <div
              style={{
                ...cardStyle,
                border: `4px solid ${accent}`,
                borderRadius: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                position: 'relative',
                padding: 18,
              }}
            >
              {cutout ? (
                <Img
                  src={staticFile(cutout)}
                  style={{
                    width: '92%',
                    height: '92%',
                    objectFit: allowCutout !== false && assets?.cutout ? 'contain' : 'cover',
                    borderRadius: 12,
                    transform: `translateY(${bob}px)`,
                    filter: isManga ? 'grayscale(1) contrast(1.5)' : 'contrast(1.15)',
                  }}
                />
              ) : (
                <svg width={380} height={380} viewBox="0 0 420 420">
                  <circle cx={210} cy={210 + bob} r={120} fill="#FACC15" stroke="#111827" strokeWidth={10} />
                  <circle cx={170} cy={185 + bob} r={14} fill="#111827" />
                  <circle cx={250} cy={185 + bob} r={14} fill="#111827" />
                  <path d={`M 160 ${245 + bob} Q 210 ${285 + bob} 260 ${245 + bob}`} fill="none" stroke="#111827" strokeWidth={10} strokeLinecap="round" />
                </svg>
              )}
            </div>
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
