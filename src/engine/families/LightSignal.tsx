import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useBeatGridPulse, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const LightSignal: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const beatPulse = useBeatGridPulse();
  const rev = useWordReveal(displayText ?? heroTitle, 0.3);

  const glowColor =
    variant === 'neon-tubes'
      ? '#FB7185'
      : variant === 'firefly-pointillism'
      ? '#FDE047'
      : variant === 'circuit-board'
      ? '#34D399'
      : '#38BDF8';

  // Deterministic Lissajous / Oscilloscope / Flow-Field SVG path
  const pathPts = Array.from({ length: 48 })
    .map((_, i) => {
      const t = i / 47;
      const x = 80 + t * 1760;
      const y =
        440 +
        Math.sin(t * Math.PI * 6 + frame * 0.12) * (140 + beatPulse * 40) +
        Math.cos(t * Math.PI * 3 - frame * 0.08) * 60;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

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
      <div style={{ width: '100%', height: '100%', backgroundColor: '#070B14', position: 'relative', padding: '72px 84px 160px' }}>
        <svg width={1920} height={880} viewBox="0 0 1920 880" style={{ position: 'absolute', inset: 0 }}>
          {variant === 'firefly-pointillism'
            ? Array.from({ length: 44 }).map((_, i) => (
                <circle
                  key={i}
                  cx={120 + ((i * 157) % 1680)}
                  cy={100 + ((i * 97 + Math.round(Math.sin(frame * 0.06 + i) * 18)) % 680)}
                  r={4 + (i % 5) * 2}
                  fill={glowColor}
                  opacity={0.45 + 0.45 * Math.abs(Math.sin(frame * 0.08 + i))}
                />
              ))
            : <path d={pathPts} fill="none" stroke={glowColor} strokeWidth={8} strokeLinecap="round" />}
        </svg>

        <div style={{ position: 'relative', zIndex: 4, opacity: rev }}>
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 24, fontWeight: 800, color: glowColor, letterSpacing: 4 }}>
            SIGNAL // {variant.toUpperCase()}
          </div>
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 108,
              lineHeight: 0.94,
              color: '#F8FAFC',
              marginTop: 18,
              textShadow: `0 0 24px ${glowColor}55`,
              textTransform: 'uppercase',
            }}
          >
            {heroTitle}
          </div>
          {(displayText || data?.metric) && (
            <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 56, fontWeight: 800, color: glowColor, marginTop: 22 }}>
              {displayText ?? data?.metric}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
