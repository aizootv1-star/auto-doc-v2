import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

export const HeroGeoMap: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    origin?: string;
    destination?: string;
    metric?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const arcProgress = interpolate(frame, [8, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const metricRev = useWordReveal(data?.metric ?? 'CORRIDOR', 0.55);

  return (
    <SceneShell
      style="geomap"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="GEO CORRIDOR"
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        {/* Full-Bleed Vector Map Dots + Flight Corridor Arc */}
        <svg width={1920} height={820} viewBox="0 0 1920 820" style={{ width: '100%', height: '100%' }}>
          {Array.from({ length: 56 }).map((_, i) => {
            const x = 140 + ((i * 137) % 1640);
            const y = 90 + ((i * 89) % 600);
            return <circle key={i} cx={x} cy={y} r={5 + (i % 3) * 2} fill="rgba(56, 189, 248, 0.28)" />;
          })}
          <path
            d="M 360 540 Q 960 120 1560 440"
            fill="none"
            stroke="#F59E0B"
            strokeWidth={7}
            strokeDasharray={1600}
            strokeDashoffset={1600 * (1 - arcProgress)}
          />
          <circle cx={360} cy={540} r={22} fill="#38BDF8" />
          <circle cx={1560} cy={440} r={22} fill="#EF4444" />
        </svg>

        <div style={{ position: 'absolute', left: 260, bottom: 180, fontFamily: EDITORIAL_FONTS.poster, fontSize: 58, color: '#F8FAFC' }}>
          {data?.origin ?? 'BENGALURU'}
        </div>
        <div style={{ position: 'absolute', right: 240, bottom: 260, fontFamily: EDITORIAL_FONTS.poster, fontSize: 58, color: '#F8FAFC' }}>
          {data?.destination ?? 'DELAWARE'}
        </div>
        {data?.metric && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 110,
              transform: 'translateX(-50%)',
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 108,
              color: '#F59E0B',
              opacity: metricRev,
            }}
          >
            {data.metric}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
