import React from 'react';
import { Img, staticFile } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useTactileFrame, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const ToonComic: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const tactile = useTactileFrame(12);
  const rev = useWordReveal(displayText ?? heroTitle, 0.25);
  const isManga = variant === 'manga-panels';
  const bg = isManga ? '#FFFFFF' : variant === 'scifi-toon' ? '#1E1B4B' : '#FEF3C7';
  const ink = variant === 'scifi-toon' ? '#F8FAFC' : '#111827';
  const accent = isManga ? '#111827' : '#DC2626';
  const bob = Math.sin(tactile * 0.16) * 8;
  const cutout = assets?.cutout ?? assets?.photo;

  return (
    <SceneShell
      style={variant}
      zone={zone}
      heroTitle={heroTitle}
      badgeText={`COMIC // ${variant.toUpperCase()}`}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', backgroundColor: bg, position: 'relative', padding: '56px 72px 156px' }}>
        {/* Multi-Panel Comic / Manga Frame Grid (Pure Code SVG, Zero AI Images) */}
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'grid',
            gridTemplateColumns: '1.25fr 0.75fr',
            gap: 24,
          }}
        >
          <div
            style={{
              border: `8px solid ${accent}`,
              backgroundColor: variant === 'scifi-toon' ? '#312E81' : '#FFFBEB',
              padding: '44px 48px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              opacity: rev,
            }}
          >
            <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 102, lineHeight: 0.94, color: ink, textTransform: 'uppercase' }}>
              {heroTitle}
            </div>
            {(displayText || data?.caption) && (
              <div
                style={{
                  marginTop: 28,
                  padding: '14px 24px',
                  backgroundColor: '#FACC15',
                  border: '4px solid #111827',
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: 52,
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
              border: `8px solid ${accent}`,
              backgroundColor: isManga ? '#F1F5F9' : '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {cutout ? (
              <Img
                src={staticFile(cutout)}
                style={{
                  width: '88%',
                  height: '88%',
                  objectFit: assets?.cutout ? 'contain' : 'cover',
                  transform: `translateY(${bob}px)`,
                  filter: isManga ? 'grayscale(1) contrast(1.8)' : 'contrast(1.2)',
                }}
              />
            ) : (
              <svg width={420} height={420} viewBox="0 0 420 420">
                <circle cx={210} cy={210 + bob} r={120} fill="#FACC15" stroke="#111827" strokeWidth={10} />
                <circle cx={170} cy={185 + bob} r={14} fill="#111827" />
                <circle cx={250} cy={185 + bob} r={14} fill="#111827" />
                <path d={`M 160 ${245 + bob} Q 210 ${285 + bob} 260 ${245 + bob}`} fill="none" stroke="#111827" strokeWidth={10} strokeLinecap="round" />
              </svg>
            )}
          </div>
        </div>
      </div>
    </SceneShell>
  );
};
