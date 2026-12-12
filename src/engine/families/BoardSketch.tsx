import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { BrandLogoCard, CameraRig25D } from '../../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useViewportMetrics, useScenePalette, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const BoardSketch: React.FC<FamilyProps> = ({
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
  const { width: vpW, height: vpH, isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, variant, shellMode ?? 'dark-cinema');
  const accent = variant === 'chalkboard' ? '#FDE047' : variant === 'marker-paper' ? palette.danger : palette.accent;
  const drawProg = interpolate(frame, [4, 54], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const rev = useWordReveal(displayText ?? heroTitle, 0.35);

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
          <svg
            width={Math.max(320, vpW - padX * 2)}
            height={isVertical ? Math.round(vpH * 0.34) : 520}
            viewBox="0 0 1740 520"
            preserveAspectRatio="xMidYMid meet"
            style={{ position: 'absolute', left: padX, top: isVertical ? 220 : 260, pointerEvents: 'none' }}
          >
            {variant === 'stick-explainer' ? (
              <g stroke={palette.ink} strokeWidth={8} fill="none" strokeLinecap="round">
                <circle cx={260} cy={150} r={48} strokeDasharray={320} strokeDashoffset={320 * (1 - drawProg)} />
                <path d="M 260 198 L 260 350 M 260 245 L 180 305 M 260 245 L 360 215 M 260 350 L 200 470 M 260 350 L 325 470" strokeDasharray={800} strokeDashoffset={800 * (1 - drawProg)} />
                <path d="M 420 260 Q 720 140 1040 240 T 1580 180" stroke={accent} strokeWidth={10} strokeDasharray={1500} strokeDashoffset={1500 * (1 - drawProg)} />
              </g>
            ) : (
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path
                  d="M 40 380 C 280 120, 480 460, 760 220 C 1020 20, 1280 420, 1680 140"
                  stroke={accent}
                  strokeWidth={10}
                  strokeDasharray={2200}
                  strokeDashoffset={2200 * (1 - drawProg)}
                />
                <rect
                  x={40}
                  y={40}
                  width={1660}
                  height={440}
                  rx={18}
                  stroke={palette.ink}
                  strokeWidth={3}
                  opacity={0.22}
                  strokeDasharray={4400}
                  strokeDashoffset={4400 * (1 - drawProg)}
                />
              </g>
            )}
          </svg>

          <div style={{ position: 'relative', zIndex: 4, opacity: rev }}>
            {assets?.logos && assets.logos.length > 0 && (
              <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                {assets.logos.slice(0, 3).map((l) => (
                  <BrandLogoCard key={l.slug} logoPath={l.path} size={40} />
                ))}
              </div>
            )}
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.hand,
                fontSize: isVertical ? 60 : 90,
                lineHeight: 0.98,
                color: palette.ink,
                maxWidth: 1560,
              }}
            >
              {heroTitle}
            </div>
            {(displayText || data?.note) && (
              <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 60, color: accent, marginTop: 18 }}>
                {displayText ?? data?.note}
              </div>
            )}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
