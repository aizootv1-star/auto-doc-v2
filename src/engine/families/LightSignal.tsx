import React from 'react';
import { useCurrentFrame } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { getDarkBentoCardStyle } from '../../theme/channelThemes';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useBeatGridPulse, useViewportMetrics, useScenePalette, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const LightSignal: React.FC<FamilyProps> = ({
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
  const beatPulse = useBeatGridPulse();
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const cardStyle = getDarkBentoCardStyle(palette);
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);

  const glowColor =
    variant === 'neon-tubes'
      ? '#FB7185'
      : variant === 'firefly-pointillism'
      ? '#FDE047'
      : variant === 'circuit-board'
      ? '#34D399'
      : palette.accent;

  const pathPts = Array.from({ length: 48 })
    .map((_, i) => {
      const t = i / 47;
      const x = vpW * 0.04 + t * (vpW * 0.92);
      const y =
        vpH * 0.58 +
        Math.sin(t * Math.PI * 6 + frame * 0.12) * (100 + beatPulse * 36) +
        Math.cos(t * Math.PI * 3 - frame * 0.08) * 44;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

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
          }}
        >
          <svg width={vpW} height={vpH} viewBox={`0 0 ${vpW} ${vpH}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {variant === 'firefly-pointillism'
              ? Array.from({ length: 44 }).map((_, i) => (
                  <circle
                    key={i}
                    cx={vpW * 0.06 + ((i * 157) % Math.max(200, Math.round(vpW * 0.88)))}
                    cy={vpH * 0.2 + ((i * 97 + Math.round(Math.sin(frame * 0.06 + i) * 18)) % Math.max(200, Math.round(vpH * 0.6)))}
                    r={4 + (i % 5) * 2}
                    fill={glowColor}
                    opacity={0.45 + 0.45 * Math.abs(Math.sin(frame * 0.08 + i))}
                  />
                ))
              : <path d={pathPts} fill="none" stroke={glowColor} strokeWidth={7} strokeLinecap="round" opacity={0.85} />}
          </svg>

          <div
            style={{
              ...cardStyle,
              position: 'relative',
              zIndex: 4,
              borderRadius: 22,
              padding: '38px 44px',
              maxWidth: 1180,
              opacity: rev,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
              <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 18, fontWeight: 800, color: glowColor, letterSpacing: 4 }}>
                SIGNAL // {variant.toUpperCase()}
              </span>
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
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: isVertical ? 60 : 92,
                lineHeight: 0.94,
                color: palette.ink,
                textShadow: `0 0 24px ${glowColor}44`,
                textTransform: 'uppercase',
              }}
            >
              {heroTitle}
            </div>
            {(displayText || data?.metric) && (
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 50, fontWeight: 800, color: glowColor, marginTop: 20 }}>
                {displayText ?? data?.metric}
              </div>
            )}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
