import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroGeoMap: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    origin?: string;
    destination?: string;
    metric?: string;
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const arcProgress = interpolate(frame, [10, 50], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const pinPop = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });

  return (
    <SceneShell
      style="geomap"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="GEO CORRIDOR FLYOVER"
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1500,
          height: 580,
          borderRadius: 24,
          backgroundColor: 'rgba(15, 42, 78, 0.85)',
          border: '2px solid rgba(56, 189, 248, 0.35)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <svg width={1500} height={580} viewBox="0 0 1500 580">
          {/* Latitude/Longitude Grid */}
          {[1, 2, 3, 4].map((i) => (
            <line key={`h-${i}`} x1={0} y1={i * 116} x2={1500} y2={i * 116} stroke="rgba(56,189,248,0.14)" />
          ))}
          {[1, 2, 3, 4, 5].map((i) => (
            <line key={`v-${i}`} x1={i * 250} y1={0} x2={i * 250} y2={580} stroke="rgba(56,189,248,0.14)" />
          ))}

          {/* Flight / Capital Flow Arc */}
          <path
            d="M 300 400 Q 750 80 1200 260"
            fill="none"
            stroke="#F59E0B"
            strokeWidth={6}
            strokeDasharray="980"
            strokeDashoffset={980 * (1 - arcProgress)}
            strokeLinecap="round"
          />

          {/* Origin & Destination Pins */}
          <g transform={`translate(300, 400) scale(${pinPop})`}>
            <circle r={18} fill="#38BDF8" />
            <circle r={34} fill="none" stroke="#38BDF8" strokeWidth={3} opacity={0.45} />
            <text x={0} y={56} textAnchor="middle" fill="#F8FAFC" fontSize={24} fontFamily={EDITORIAL_FONTS.display} fontWeight={800}>
              {data?.origin ?? 'BENGALURU HQ'}
            </text>
          </g>
          <g transform={`translate(1200, 260) scale(${pinPop})`}>
            <circle r={18} fill="#F59E0B" />
            <circle r={34} fill="none" stroke="#F59E0B" strokeWidth={3} opacity={0.45} />
            <text x={0} y={56} textAnchor="middle" fill="#F8FAFC" fontSize={24} fontFamily={EDITORIAL_FONTS.display} fontWeight={800}>
              {data?.destination ?? 'GLOBAL / US ENTITIES'}
            </text>
          </g>
        </svg>

        {data?.metric && (
          <div
            style={{
              position: 'absolute',
              left: 44,
              top: 36,
              padding: '12px 22px',
              borderRadius: 12,
              backgroundColor: 'rgba(11, 37, 69, 0.92)',
              border: '1.5px solid #38BDF8',
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 22,
              color: '#38BDF8',
              fontWeight: 700,
            }}
          >
            {data.metric}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
