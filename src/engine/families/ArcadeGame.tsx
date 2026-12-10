import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useTactileFrame, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const ArcadeGame: React.FC<FamilyProps> = ({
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
  const score = Math.floor(interpolate(frame, [0, 90], [100, 9999], { extrapolateRight: 'clamp' }));
  const isLight = variant === 'living-screencast';
  const bg = isLight ? '#F8FAFC' : '#0B1026';
  const ink = isLight ? '#0F172A' : '#F8FAFC';
  const neon = variant === 'game-show' ? '#F59E0B' : '#22D3EE';

  return (
    <SceneShell
      style={variant}
      zone={zone}
      heroTitle={heroTitle}
      badgeText={`ARCADE // ${variant.toUpperCase()}`}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', backgroundColor: bg, padding: '64px 84px 160px', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: EDITORIAL_FONTS.mono, fontSize: 28, fontWeight: 800, color: neon }}>
          <span>1UP // {variant.toUpperCase()}</span>
          <span>SCORE {String(score).padStart(6, '0')}</span>
        </div>

        {/* Stepped Pixel Block Bar */}
        <div style={{ display: 'flex', gap: 12, marginTop: 48 }}>
          {Array.from({ length: 14 }).map((_, i) => (
            <div
              key={i}
              style={{
                width: 44,
                height: 44,
                backgroundColor: i < ((Math.floor(tactile / 5) % 14) + 1) ? neon : 'rgba(148,163,184,0.2)',
              }}
            />
          ))}
        </div>

        <div style={{ marginTop: 64, opacity: rev }}>
          <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 108, lineHeight: 0.94, color: ink, textTransform: 'uppercase' }}>
            {heroTitle}
          </div>
          {(displayText || data?.subtitle) && (
            <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 52, fontWeight: 800, color: '#FACC15', marginTop: 24 }}>
              {displayText ?? data?.subtitle}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
