import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const RetroTape: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const isCrt = variant === 'ascii-crt';
  const isVhs = variant === 'backrooms';
  const bg = isCrt ? '#041208' : variant === 'one-bit-dither' ? '#09090B' : '#12110E';
  const accent = isCrt ? '#22C55E' : isVhs ? '#FACC15' : '#E5E7EB';
  const rev = useWordReveal(displayText ?? heroTitle, 0.25);
  const trackingY = ((frame * 14) % 980) + 40;
  const flicker = 0.92 + ((frame % 5) === 0 ? -0.08 : 0.04);
  const cutout = assets?.cutout ?? assets?.photo;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      heroTitle={heroTitle}
      badgeText={variant.toUpperCase()}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: bg,
          opacity: flicker,
          position: 'relative',
          padding: '72px 88px 160px',
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 6px)',
        }}
      >
        {cutout && (
          <Img
            src={staticFile(cutout)}
            style={{
              position: 'absolute',
              right: 88,
              top: 130,
              width: 620,
              height: 540,
              objectFit: assets?.cutout ? 'contain' : 'cover',
              filter: isCrt
                ? 'grayscale(1) sepia(1) hue-rotate(85deg) contrast(1.5)'
                : 'grayscale(1) contrast(1.45)',
            }}
          />
        )}

        {/* VHS Tracking Bar / Silent Film Sprockets */}
        {isVhs && (
          <div style={{ position: 'absolute', left: 0, right: 0, top: trackingY, height: 14, backgroundColor: 'rgba(255,255,255,0.16)' }} />
        )}

        <div style={{ maxWidth: cutout ? 1040 : 1680, position: 'relative', zIndex: 4, opacity: rev }}>
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 26, fontWeight: 800, color: accent }}>
            {isVhs ? `REC • 00:${String(Math.floor(frame / 60)).padStart(2, '0')}` : `CH // ${variant.toUpperCase()}`}
          </div>
          <div
            style={{
              fontFamily: isCrt ? EDITORIAL_FONTS.mono : EDITORIAL_FONTS.poster,
              fontSize: 96,
              lineHeight: 0.96,
              color: accent,
              marginTop: 20,
              textTransform: 'uppercase',
              textShadow: isVhs ? '4px 0 0 #EF4444, -4px 0 0 #06B6D4' : undefined,
            }}
          >
            {heroTitle}
          </div>
          {(displayText || data?.subtitle) && (
            <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 44, color: '#F8FAFC', marginTop: 28 }}>
              {displayText ?? data?.subtitle}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
