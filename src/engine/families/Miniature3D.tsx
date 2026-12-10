import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const Miniature3D: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);
  const rot = interpolate(frame, [0, Math.max(1, durationInFrames)], [-6, 6]);
  const isDark = ['white-model', 'data-physical', 'glass-product', 'map-explainer'].includes(variant);
  const bg = isDark ? '#0B2545' : '#F3EFE6';
  const ink = isDark ? '#F8FAFC' : '#111827';
  const cols = ['#EF4444', '#F59E0B', '#0284C7', '#10B981'];

  return (
    <SceneShell
      style={variant}
      zone={zone}
      heroTitle={heroTitle}
      badgeText={`3D MINIATURE // ${variant.toUpperCase()}`}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', backgroundColor: bg, position: 'relative', padding: '72px 84px 160px', perspective: 1400 }}>
        {/* CPU-Fast CSS-3D Isometric Miniature Blocks / Transit / Blob Stage */}
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 170,
            display: 'flex',
            gap: 28,
            alignItems: 'flex-end',
            transform: `rotateX(18deg) rotateY(${rot}deg)`,
          }}
        >
          {[180, 290, 230, 360].map((h, i) => (
            <div
              key={i}
              style={{
                width: 110,
                height: h * Math.max(0.25, rev),
                backgroundColor: cols[i],
                borderRadius: variant === 'brick-toy' ? 4 : variant === 'pip-simulation' ? 55 : 12,
                boxShadow: '14px 18px 0px rgba(0,0,0,0.22)',
              }}
            />
          ))}
        </div>

        <div style={{ maxWidth: 980, position: 'relative', zIndex: 4, opacity: rev }}>
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, fontWeight: 800, color: '#F59E0B', letterSpacing: 4 }}>
            MODEL // {variant.toUpperCase()}
          </div>
          <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 108, lineHeight: 0.94, color: ink, marginTop: 18, textTransform: 'uppercase' }}>
            {heroTitle}
          </div>
          {(displayText || data?.metric) && (
            <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 64, color: '#0284C7', marginTop: 22 }}>
              {displayText ?? data?.metric}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
