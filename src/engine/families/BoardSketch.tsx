import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const BoardSketch: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const isChalk = variant === 'chalkboard';
  const bg = isChalk ? '#1A2B22' : variant === 'ipad-sketch' ? '#0F172A' : '#FAF8F2';
  const ink = isChalk || variant === 'ipad-sketch' ? '#F8FAFC' : '#111827';
  const accent = isChalk ? '#FDE047' : variant === 'marker-paper' ? '#EF4444' : '#0284C7';
  const drawProg = interpolate(frame, [4, 54], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const rev = useWordReveal(displayText ?? heroTitle, 0.35);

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
      <div style={{ width: '100%', height: '100%', backgroundColor: bg, position: 'relative', padding: '72px 84px 160px' }}>
        {/* Progressive Hand-Drawn SVG Path */}
        <svg width={1750} height={540} viewBox="0 0 1750 540" style={{ position: 'absolute', left: 84, top: 240 }}>
          {variant === 'stick-explainer' ? (
            <g stroke={ink} strokeWidth={8} fill="none" strokeLinecap="round">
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
                x={60}
                y={60}
                width={1620}
                height={420}
                rx={16}
                stroke={ink}
                strokeWidth={4}
                opacity={0.28}
                strokeDasharray={4200}
                strokeDashoffset={4200 * (1 - drawProg)}
              />
            </g>
          )}
        </svg>

        <div style={{ position: 'relative', zIndex: 4, opacity: rev }}>
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.hand,
              fontSize: 98,
              lineHeight: 0.98,
              color: ink,
              maxWidth: 1560,
            }}
          >
            {heroTitle}
          </div>
          {(displayText || data?.note) && (
            <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 64, color: accent, marginTop: 20 }}>
              {displayText ?? data?.note}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
