import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

interface Candle {
  label: string;
  open: number;
  close: number;
  high: number;
  low: number;
}

export const HeroCandlestickWipe: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    ticker?: string;
    dropStat?: string;
    candles?: Candle[];
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'candlestick')];

  const candles: Candle[] = data?.candles?.length
    ? data.candles
    : [
        { label: 'Q1', open: 72, close: 84, high: 88, low: 70 },
        { label: 'Q2', open: 84, close: 98, high: 102, low: 82 },
        { label: 'Q3', open: 98, close: 62, high: 99, low: 56 },
        { label: 'Q4', open: 62, close: 26, high: 65, low: 20 },
        { label: 'NOW', open: 26, close: 6, high: 28, low: 3 },
      ];

  const dropStat = data?.dropStat ?? '-95% WIPEOUT';
  const statReveal = useWordReveal(dropStat, 0.8);

  const W = 1920;
  const H = 680;
  const slotW = W / candles.length;
  const pts = candles.map((c, i) => {
    const x = i * slotW + slotW * 0.5;
    const y = H - (c.close / 108) * (H - 80) - 40;
    return `${x},${y}`;
  });
  const lineReveal = interpolate(frame, [6, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneShell
      style="candlestick"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.ticker ?? 'VALUATION CRASH'}
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'flex-end' }}>
        {/* Full-Bleed Red Crash Curve & Candlesticks */}
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 680 }}>
          <defs>
            <linearGradient id="crashGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.danger} stopOpacity={0.35} />
              <stop offset="100%" stopColor={palette.danger} stopOpacity={0} />
            </linearGradient>
          </defs>
          {candles.map((c, idx) => {
            const delay = idx * 7;
            const reveal = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 14, stiffness: 130 } });
            const isUp = c.close >= c.open;
            const color = isUp ? palette.emerald : palette.danger;
            const cx = idx * slotW + slotW * 0.5;
            const yHigh = H - (c.high / 108) * (H - 80) - 40;
            const yLow = H - (c.low / 108) * (H - 80) - 40;
            const yOpen = H - (c.open / 108) * (H - 80) - 40;
            const yClose = H - (c.close / 108) * (H - 80) - 40;
            const topY = Math.min(yOpen, yClose);
            const bodyH = Math.max(12, Math.abs(yClose - yOpen)) * reveal;

            return (
              <g key={idx} opacity={reveal}>
                <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth={6} />
                <rect x={cx - 48} y={topY} width={96} height={bodyH} rx={4} fill={color} />
                <text
                  x={cx}
                  y={H - 8}
                  textAnchor="middle"
                  fill={palette.mutedInk}
                  fontSize={24}
                  fontWeight={800}
                  fontFamily={EDITORIAL_FONTS.mono}
                >
                  {c.label}
                </text>
              </g>
            );
          })}
          <polyline
            points={pts.join(' ')}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={6}
            strokeDasharray={2600}
            strokeDashoffset={2600 * (1 - lineReveal)}
          />
        </svg>

        {/* Word-Synced Giant Crash Hammer Overlay */}
        <div
          style={{
            position: 'absolute',
            right: 84,
            top: 40,
            textAlign: 'right',
            transform: `scale(${interpolate(statReveal, [0, 1], [0.82, 1])})`,
            opacity: statReveal,
          }}
        >
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 128,
              lineHeight: 0.9,
              color: palette.danger,
              textShadow: '0 14px 36px rgba(0,0,0,0.65)',
            }}
          >
            {dropStat}
          </div>
        </div>
      </div>
    </SceneShell>
  );
};
