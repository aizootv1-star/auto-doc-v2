import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CITY_COORDS, MAP_HEIGHT, MAP_WIDTH, WORLD_LAND_PATHS, projectLonLat } from '../data/worldLandPaths';
import { useChannelId } from '../theme/channelThemes';
import { EDITORIAL_FONTS, resolveChannelAwarePalette } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { resolveShellMode, SceneShell, useViewportMetrics, useWordReveal } from './SceneShell';

type GeoCityInput = string | { label?: string; name?: string; lat?: number; lon?: number };

function cityLabel(val: GeoCityInput | undefined, def: string): string {
  if (!val) return def;
  if (typeof val === 'string') return val.trim() || def;
  return String(val.label || val.name || def).trim() || def;
}

function resolveCity(val: GeoCityInput | undefined, fallback: [number, number]): [number, number] {
  if (!val) return projectLonLat(fallback[0], fallback[1]);
  if (typeof val === 'object') {
    if (typeof val.lon === 'number' && typeof val.lat === 'number') {
      return projectLonLat(val.lon, val.lat);
    }
    const label = cityLabel(val, '');
    return resolveCity(label, fallback);
  }
  const key = val.trim().toUpperCase();
  const ll =
    CITY_COORDS[key] ??
    CITY_COORDS[key.replace(/\s+/g, '_')] ??
    CITY_COORDS[key.replace(/_/g, ' ')] ??
    fallback;
  return projectLonLat(ll[0], ll[1]);
}

function computeRegionalViewBox(points: Array<[number, number]>, aspect: number): {
  vbX: number;
  vbY: number;
  vbW: number;
  vbH: number;
} {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const spanX = Math.max(260, (maxX - minX) * 2.15);
  const spanY = Math.max(220, (maxY - minY) * 2.35);

  let vbW = Math.max(spanX, spanY * aspect);
  let vbH = vbW / Math.max(0.4, aspect);
  if (vbH > MAP_HEIGHT) {
    vbH = MAP_HEIGHT;
    vbW = Math.min(MAP_WIDTH, vbH * aspect);
  }
  if (vbW > MAP_WIDTH) {
    vbW = MAP_WIDTH;
    vbH = Math.min(MAP_HEIGHT, vbW / Math.max(0.4, aspect));
  }

  const vbX = Math.max(0, Math.min(MAP_WIDTH - vbW, cx - vbW / 2));
  const vbY = Math.max(0, Math.min(MAP_HEIGHT - vbH, cy - vbH / 2));
  return { vbX, vbY, vbW, vbH };
}

export const HeroGeoMap: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    origin?: GeoCityInput;
    destination?: GeoCityInput;
    destinations?: GeoCityInput[];
    metric?: string;
  };
}> = ({ heroTitle, zone, shellMode, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { width, height, isVertical, bottomSafe } = useViewportMetrics();
  const channel = useChannelId();
  const palette = resolveChannelAwarePalette(channel, zone, 'geomap', resolveShellMode(shellMode, 'geomap'));

  const arcProgress = interpolate(frame, [8, 46], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const pulseCycle = (frame % 45) / 45;
  const metricRev = useWordReveal(data?.metric ?? 'CORRIDOR', 0.35);

  const originName = cityLabel(data?.origin, 'MUMBAI');
  const originPt = resolveCity(data?.origin ?? 'MUMBAI', [72.88, 19.08]);

  const rawDests: GeoCityInput[] =
    Array.isArray(data?.destinations) && data.destinations.length > 0
      ? data.destinations
      : [data?.destination ?? 'SINGAPORE'];

  const destNames: string[] = rawDests.map((d) => cityLabel(d, 'DESTINATION'));
  const destItems = rawDests.map((d, idx) => ({
    name: cityLabel(d, 'DESTINATION'),
    pt: resolveCity(d, idx === 0 ? [103.82, 1.35] : [55.27, 25.2]),
  }));

  const aspect = width / Math.max(1, height);
  const { vbX, vbY, vbW, vbH } = computeRegionalViewBox([originPt, ...destItems.map((d) => d.pt)], aspect);
  const sf = Math.max(0.45, vbW / MAP_WIDTH);
  const camZoom = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const labelStr = `${originName} -> ${destNames.join(' • ')}`;

  return (
    <SceneShell
      style="geomap"
      zone={zone}
      shellMode={shellMode ?? 'fullbleed'}
      heroTitle={heroTitle}
      badgeText="GEO CORRIDOR"
      sourceCitation={sourceCitation ?? 'Natural Earth 110m (Public Domain)'}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#051124' }}>
        <div
          style={{
            width: '100%',
            height: '100%',
            transform: `scale(${camZoom})`,
            transformOrigin: '50% 50%',
          }}
        >
          <svg
            width={width}
            height={height}
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            preserveAspectRatio="xMidYMid slice"
            style={{ width: '100%', height: '100%' }}
          >
            <defs>
              <radialGradient id="oceanGlow" cx="55%" cy="48%" r="60%">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0.16)" />
                <stop offset="100%" stopColor="rgba(5, 17, 36, 0)" />
              </radialGradient>
            </defs>
            <rect x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#oceanGlow)" />
            {Array.from({ length: 24 }).map((_, i) => (
              <line
                key={`lon-${i}`}
                x1={i * 80}
                y1={0}
                x2={i * 80}
                y2={MAP_HEIGHT}
                stroke="rgba(56, 189, 248, 0.14)"
                strokeWidth={1.2 * sf}
              />
            ))}
            {Array.from({ length: 12 }).map((_, i) => (
              <line
                key={`lat-${i}`}
                x1={0}
                y1={i * 70}
                x2={MAP_WIDTH}
                y2={i * 70}
                stroke="rgba(56, 189, 248, 0.14)"
                strokeWidth={1.2 * sf}
              />
            ))}

            {WORLD_LAND_PATHS.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="rgba(30, 64, 115, 0.82)"
                stroke="rgba(125, 211, 252, 0.65)"
                strokeWidth={1.8 * sf}
              />
            ))}

            {destItems.map((dest, idx) => {
              const [x1, y1] = originPt;
              const [x2, y2] = dest.pt;
              const cx = (x1 + x2) / 2;
              const cy = Math.min(y1, y2) - Math.max(42 * sf, Math.hypot(x2 - x1, y2 - y1) * 0.24);
              return (
                <g key={idx}>
                  <path
                    d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth={5 * sf}
                    strokeDasharray={2200 * sf}
                    strokeDashoffset={2200 * sf * (1 - arcProgress)}
                  />
                  <circle cx={x2} cy={y2} r={12 * sf} fill={palette.danger} opacity={0.22} />
                  <circle
                    cx={x2}
                    cy={y2}
                    r={(7 + pulseCycle * 16) * sf}
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth={2 * sf}
                    opacity={(1 - pulseCycle) * 0.85}
                  />
                  <circle cx={x2} cy={y2} r={5.5 * sf} fill="#EF4444" stroke="#FFFFFF" strokeWidth={2 * sf} />
                  <text
                    x={x2}
                    y={y2 + 22 * sf}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    stroke="#051124"
                    strokeWidth={4 * sf}
                    paintOrder="stroke"
                    fontSize={16 * sf}
                    fontWeight={800}
                    fontFamily={EDITORIAL_FONTS.mono}
                  >
                    {dest.name.toUpperCase()}
                  </text>
                </g>
              );
            })}

            <circle cx={originPt[0]} cy={originPt[1]} r={14 * sf} fill="#38BDF8" opacity={0.22} />
            <circle
              cx={originPt[0]}
              cy={originPt[1]}
              r={(8 + pulseCycle * 18) * sf}
              fill="none"
              stroke="#38BDF8"
              strokeWidth={2 * sf}
              opacity={(1 - pulseCycle) * 0.85}
            />
            <circle
              cx={originPt[0]}
              cy={originPt[1]}
              r={6 * sf}
              fill="#38BDF8"
              stroke="#FFFFFF"
              strokeWidth={2.2 * sf}
            />
            <text
              x={originPt[0] - 12 * sf}
              y={originPt[1] + 24 * sf}
              textAnchor="end"
              fill="#38BDF8"
              stroke="#051124"
              strokeWidth={4.5 * sf}
              paintOrder="stroke"
              fontSize={17 * sf}
              fontWeight={900}
              fontFamily={EDITORIAL_FONTS.mono}
            >
              {originName.toUpperCase()}
            </text>
          </svg>
        </div>

        {/* Responsive Title + Metric Stack (Zero Horizontal Overlap on 9:16) */}
        <div
          style={{
            position: 'absolute',
            left: isVertical ? 56 : 72,
            right: isVertical ? 56 : 72,
            top: isVertical ? 76 : 44,
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: isVertical ? 14 : 32,
          }}
        >
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: isVertical ? 60 : 72,
              lineHeight: /[\u0900-\u097F]/.test(heroTitle || '') ? 1.24 : 0.96,
              color: '#F8FAFC',
              textTransform: /[\u0900-\u097F]/.test(heroTitle || '') ? 'none' : 'uppercase',
              textShadow: '0 8px 24px rgba(0,0,0,0.65)',
              maxWidth: isVertical ? '100%' : 920,
            }}
          >
            {heroTitle}
          </div>

          {data?.metric && (
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: isVertical ? 68 : 88,
                lineHeight: 0.94,
                color: '#F59E0B',
                opacity: metricRev,
                textShadow: '0 10px 28px rgba(0,0,0,0.65)',
                flexShrink: 0,
              }}
            >
              {data.metric}
            </div>
          )}
        </div>

        <div
          style={{
            position: 'absolute',
            left: isVertical ? 56 : 72,
            right: isVertical ? 56 : undefined,
            bottom: bottomSafe,
            fontFamily: EDITORIAL_FONTS.poster,
            fontSize: isVertical ? 38 : 48,
            color: '#38BDF8',
            backgroundColor: 'rgba(8, 29, 56, 0.86)',
            padding: '10px 22px',
            borderRadius: 10,
            border: '1.5px solid rgba(56, 189, 248, 0.42)',
            textAlign: isVertical ? 'center' : 'left',
          }}
        >
          {labelStr}
        </div>
      </div>
    </SceneShell>
  );
};
