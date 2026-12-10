import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const MotionPoster: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const rev = useWordReveal(displayText ?? heroTitle, 0.25);

  const isDark = ['spy-titles', 'art-deco', 'dark-keynote', 'countdown', 'news-package', 'kino-montage', 'text-flash-cuts'].includes(variant);
  const bg = variant === 'art-deco' ? '#0D1321' : isDark ? '#111827' : '#F6F4EE';
  const ink = isDark ? '#F8FAFC' : '#111827';
  const accent = variant === 'art-deco' ? '#D4AF37' : variant === 'bauhaus-shapes' ? '#2563EB' : '#EF4444';
  const zoomScale = variant === 'flat-space-explainer' ? interpolate(frame, [0, 120], [1.18, 1.0], { extrapolateRight: 'clamp' }) : 1;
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
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: bg,
          position: 'relative',
          padding: '72px 84px 160px',
          transform: `scale(${zoomScale})`,
        }}
      >
        {/* Constructivist / Bauhaus / Spy Geometric Backdrop */}
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, opacity: 0.25 }}>
          <circle cx={1460} cy={460} r={340} fill={accent} />
          <rect x={0} y={760} width={1920} height={24} fill={accent} />
          {variant === 'telestrator' && (
            <path d="M 220 620 Q 740 240 1320 480" fill="none" stroke="#FACC15" strokeWidth={14} strokeDasharray="24 14" />
          )}
        </svg>

        {cutout && (
          <Img
            src={staticFile(cutout)}
            style={{
              position: 'absolute',
              right: 90,
              top: 120,
              width: 580,
              height: 560,
              objectFit: assets?.cutout ? 'contain' : 'cover',
              filter: variant === 'silhouette-rhythm' ? 'brightness(0)' : 'contrast(1.18)',
            }}
          />
        )}

        <div style={{ maxWidth: cutout ? 1080 : 1700, position: 'relative', zIndex: 4, opacity: rev }}>
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, fontWeight: 800, color: accent, letterSpacing: 5 }}>
            {variant === 'news-package' ? 'BREAKING BRIEF' : variant.toUpperCase()}
          </div>
          <div
            style={{
              fontFamily: variant === 'art-deco' || variant === 'swiss-motion' ? EDITORIAL_FONTS.editorial : EDITORIAL_FONTS.poster,
              fontSize: 120,
              lineHeight: 0.9,
              fontWeight: 900,
              color: ink,
              marginTop: 22,
              textTransform: 'uppercase',
            }}
          >
            {heroTitle}
          </div>
          {(displayText || data?.subtitle) && (
            <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 64, color: accent, marginTop: 24 }}>
              {displayText ?? data?.subtitle}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
