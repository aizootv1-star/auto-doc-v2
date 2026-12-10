import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useTactileFrame, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const PrintCraft: React.FC<FamilyProps> = ({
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
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);

  const isDarkCraft = ['shadow-puppet', 'paper-lantern', 'stained-glass', 'printed-long-take', 'woodcut'].includes(variant);
  const bg =
    variant === 'papercut-red'
      ? '#991B1B'
      : variant === 'gilded-illumination'
      ? '#1E293B'
      : isDarkCraft
      ? '#12100E'
      : '#F5EFE2';
  const ink = isDarkCraft || variant === 'papercut-red' || variant === 'gilded-illumination' ? '#FEF3C7' : '#111827';
  const accent =
    variant === 'risograph'
      ? '#FF3B8B'
      : variant === 'gilded-illumination'
      ? '#F59E0B'
      : variant === 'pop-art'
      ? '#FACC15'
      : '#DC2626';

  const shift = Math.sin(tactile * 0.25) * 4;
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
      <div style={{ width: '100%', height: '100%', backgroundColor: bg, position: 'relative', overflow: 'hidden' }}>
        {/* Craft / Printmaking Texture Layer */}
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, opacity: 0.32 }}>
          {variant === 'stained-glass'
            ? Array.from({ length: 18 }).map((_, i) => (
                <polygon
                  key={i}
                  points={`${(i % 6) * 320},${Math.floor(i / 6) * 360} ${(i % 6) * 320 + 320},${Math.floor(i / 6) * 360 + 80} ${(i % 6) * 320 + 240},${Math.floor(i / 6) * 360 + 360}`}
                  fill={i % 3 === 0 ? '#EF4444' : i % 3 === 1 ? '#0284C7' : '#F59E0B'}
                  stroke="#09090B"
                  strokeWidth={10}
                />
              ))
            : Array.from({ length: 24 }).map((_, i) => (
                <circle
                  key={i}
                  cx={(i % 8) * 260 + 80}
                  cy={Math.floor(i / 8) * 340 + 160}
                  r={variant === 'pop-art' || variant === 'risograph' ? 68 : 110}
                  fill="none"
                  stroke={i % 2 === 0 ? accent : ink}
                  strokeWidth={variant === 'woodcut' || variant === 'engraving' ? 3 : 12}
                  strokeDasharray={variant === 'engraving' ? '6 6' : undefined}
                />
              ))}
        </svg>

        {cutout && (
          <Img
            src={staticFile(cutout)}
            style={{
              position: 'absolute',
              right: 84,
              top: 120,
              width: 600,
              height: 580,
              objectFit: assets?.cutout ? 'contain' : 'cover',
              filter:
                variant === 'risograph'
                  ? `drop-shadow(${shift}px 0 0 #00B4D8) drop-shadow(${-shift}px 0 0 #FF3B8B)`
                  : 'grayscale(0.35) contrast(1.25) drop-shadow(0 24px 34px rgba(0,0,0,0.45))',
            }}
          />
        )}

        <div style={{ position: 'absolute', left: 84, top: 160, maxWidth: cutout ? 1040 : 1680, opacity: rev }}>
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.editorial,
              fontSize: 108,
              lineHeight: 0.94,
              fontWeight: 900,
              color: ink,
              textShadow: variant === 'risograph' ? `${shift}px 3px 0 #00B4D8` : undefined,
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
                fontSize: 72,
                color: accent,
                transform: `translateY(${interpolate(rev, [0, 1], [24, 0])}px)`,
              }}
            >
              {displayText ?? data?.subtitle}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
