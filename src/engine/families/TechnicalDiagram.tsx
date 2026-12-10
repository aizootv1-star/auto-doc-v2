import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../../theme/editorialTheme';
import { SceneShell, useWordReveal } from '../SceneShell';
import type { FamilyProps } from './familyUtils';

export const TechnicalDiagram: React.FC<FamilyProps> = ({
  variant,
  heroTitle,
  displayText,
  zone,
  assets,
  sourceCitation,
  data,
}) => {
  const frame = useCurrentFrame();
  const isBlueprint = variant === 'blueprint';
  const bg = isBlueprint ? '#0A2E5C' : '#F4F6F9';
  const ink = isBlueprint ? '#EFF6FF' : '#0F172A';
  const lineCol = isBlueprint ? '#60A5FA' : '#0284C7';
  const draw = interpolate(frame, [4, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const explodeOffset = variant === 'teardown' ? interpolate(frame, [10, 50], [0, 75], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const rev = useWordReveal(displayText ?? heroTitle, 0.35);

  const specs: Array<{ label: string; value: string }> = data?.specs ?? [
    { label: 'LAYER 01', value: 'CORE CHASSIS' },
    { label: 'LAYER 02', value: 'ACTUATOR BUS' },
    { label: 'LAYER 03', value: 'THERMAL SHIELD' },
  ];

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
        {/* CAD Engineering Vector Schematic */}
        <svg width={820} height={620} viewBox="0 0 820 620" style={{ position: 'absolute', right: 72, top: 140 }}>
          {specs.slice(0, 3).map((sp, i) => {
            const y = 130 + i * 150 + (i - 1) * explodeOffset;
            return (
              <g key={i} transform={`translate(0, ${y})`}>
                <polygon
                  points="140,50 410,0 680,50 410,100"
                  fill="none"
                  stroke={i === 0 ? '#F59E0B' : lineCol}
                  strokeWidth={5}
                  strokeDasharray={1400}
                  strokeDashoffset={1400 * (1 - draw)}
                />
                <text x={410} y={58} textAnchor="middle" fill={ink} fontSize={22} fontWeight={800} fontFamily={EDITORIAL_FONTS.mono}>
                  {sp.label}: {sp.value}
                </text>
              </g>
            );
          })}
        </svg>

        <div style={{ maxWidth: 940, position: 'relative', zIndex: 4, opacity: rev }}>
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, fontWeight: 800, color: lineCol, letterSpacing: 4 }}>
            SPECIFICATION // {variant.toUpperCase()}
          </div>
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 98,
              lineHeight: 0.95,
              color: ink,
              marginTop: 18,
              textTransform: 'uppercase',
            }}
          >
            {heroTitle}
          </div>
          {displayText && (
            <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 52, fontWeight: 800, color: '#F59E0B', marginTop: 24 }}>
              {displayText}
            </div>
          )}
        </div>
      </div>
    </SceneShell>
  );
};
