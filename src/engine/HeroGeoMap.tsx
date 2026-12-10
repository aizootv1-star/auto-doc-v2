import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { CITY_COORDS, MAP_HEIGHT, MAP_WIDTH, WORLD_LAND_PATHS, projectLonLat } from '../data/worldLandPaths';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

function resolveCity(name: string | undefined, fallback: [number, number]): [number, number] {
  if (!name) return projectLonLat(fallback[0], fallback[1]);
  const key = name.trim().toUpperCase();
  const ll = CITY_COORDS[key] ?? CITY_COORDS[key.replace(/\s+/g, '_')] ?? fallback;
  return projectLonLat(ll[0], ll[1]);
}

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

  const [x1, y1] = resolveCity(data?.origin, [77.59, 12.97]); // Bengaluru default
  const [x2, y2] = resolveCity(data?.destination, [-75.53, 39.16]); // Delaware default
  const cx = (x1 + x2) / 2;
  const cy = Math.min(y1, y2) - Math.max(90, Math.abs(x2 - x1) * 0.22);

  // Subtle camera pan/zoom onto the active corridor
  const zoom = interpolate(frame, [0, 60], [1.05, 1.28], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const focusX = interpolate(arcProgress, [0, 1], [x1, cx]);
  const focusY = interpolate(arcProgress, [0, 1], [y1, (y1 + y2) / 2]);

  return (
    <SceneShell
      style="geomap"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="GEO CORRIDOR"
      sourceCitation={sourceCitation ?? 'Natural Earth 110m (Public Domain)'}
      assets={assets}
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
        <div
          style={{
            width: MAP_WIDTH,
            height: MAP_HEIGHT,
            transformOrigin: `${focusX}px ${focusY}px`,
            transform: `scale(${zoom})`,
          }}
        >
          <svg width={MAP_WIDTH} height={MAP_HEIGHT} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} style={{ width: '100%', height: '100%' }}>
            {/* Lat/Lon Graticule */}
            {Array.from({ length: 12 }).map((_, i) => (
              <line key={`lon-${i}`} x1={i * 160} y1={0} x2={i * 160} y2={MAP_HEIGHT} stroke="rgba(56, 189, 248, 0.12)" strokeWidth={1.2} />
            ))}
            {Array.from({ length: 6 }).map((_, i) => (
              <line key={`lat-${i}`} x1={0} y1={i * 140} x2={MAP_WIDTH} y2={i * 140} stroke="rgba(56, 189, 248, 0.12)" strokeWidth={1.2} />
            ))}

            {/* Real Natural Earth Coastlines */}
            {WORLD_LAND_PATHS.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="rgba(30, 64, 115, 0.72)"
                stroke="rgba(125, 211, 252, 0.55)"
                strokeWidth={1.6}
              />
            ))}

            {/* Corridor Great-Circle Arc */}
            <path
              d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={6}
              strokeDasharray={2200}
              strokeDashoffset={2200 * (1 - arcProgress)}
            />
            <circle cx={x1} cy={y1} r={14} fill="#38BDF8" stroke="#FFFFFF" strokeWidth={3} />
            <circle cx={x2} cy={y2} r={14} fill="#EF4444" stroke="#FFFFFF" strokeWidth={3} />
          </svg>
        </div>

        <div style={{ position: 'absolute', left: 84, bottom: 180, fontFamily: EDITORIAL_FONTS.poster, fontSize: 56, color: '#38BDF8' }}>
          {data?.origin ?? 'BENGALURU'} → {data?.destination ?? 'DELAWARE'}
        </div>
        {data?.metric && (
          <div
            style={{
              position: 'absolute',
              right: 84,
              top: 110,
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 104,
              color: '#F59E0B',
              opacity: metricRev,
              textShadow: '0 10px 28px rgba(0,0,0,0.65)',
            }}
          >
            {data.metric}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
