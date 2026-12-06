import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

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
  sourceCitation?: string;
  data?: {
    ticker?: string;
    dropPercent?: string;
    candles?: Candle[];
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'candlestick')];

  const candles: Candle[] = data?.candles?.length
    ? data.candles
    : [
        { label: 'Q1', open: 60, close: 72, high: 76, low: 58 },
        { label: 'Q2', open: 72, close: 88, high: 94, low: 70 },
        { label: 'Q3', open: 88, close: 96, high: 100, low: 84 },
        { label: 'Q4', open: 96, close: 62, high: 98, low: 55 },
        { label: 'Q1*', open: 62, close: 34, high: 65, low: 28 },
        { label: 'Q2*', open: 34, close: 14, high: 38, low: 10 },
      ];

  const wipeProgress = interpolate(frame, [10, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const alertPop = spring({ frame: Math.max(0, frame - 36), fps, config: { damping: 12, stiffness: 150 } });

  const chartW = 1320;
  const chartH = 520;
  const stepX = chartW / candles.length;

  return (
    <SceneShell
      style="candlestick"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.ticker ?? 'MARKET WIPEOUT'}
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1480,
          backgroundColor: palette.cardBg,
          border: `2px solid ${palette.cardBorder}`,
          borderRadius: 24,
          padding: '36px 44px',
          position: 'relative',
          boxShadow: palette.cardShadow,
        }}
      >
        {/* Crash Badge */}
        <div
          style={{
            position: 'absolute',
            right: 44,
            top: 32,
            backgroundColor: 'rgba(239, 68, 68, 0.16)',
            border: '2px solid #EF4444',
            color: '#F87171',
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 32,
            fontWeight: 900,
            padding: '10px 22px',
            borderRadius: 12,
            transform: `scale(${alertPop})`,
            opacity: alertPop,
          }}
        >
          {data?.dropPercent ?? '-85% CRASH'}
        </div>

        <svg width={chartW} height={chartH} viewBox={`0 0 ${chartW} ${chartH}`} style={{ overflow: 'visible' }}>
          {/* Horizontal Grid */}
          {[0.2, 0.4, 0.6, 0.8].map((r, i) => (
            <line
              key={i}
              x1={0}
              y1={chartH * r}
              x2={chartW}
              y2={chartH * r}
              stroke="rgba(148,163,184,0.16)"
              strokeDasharray="6 8"
            />
          ))}

          {candles.map((c, idx) => {
            const reveal = interpolate(wipeProgress * candles.length, [idx, idx + 0.7], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const isDown = c.close < c.open;
            const color = isDown ? '#EF4444' : '#10B981';
            const cx = idx * stepX + stepX * 0.5;
            const yHigh = chartH - (c.high / 105) * (chartH - 50) - 25;
            const yLow = chartH - (c.low / 105) * (chartH - 50) - 25;
            const yOpen = chartH - (c.open / 105) * (chartH - 50) - 25;
            const yClose = chartH - (c.close / 105) * (chartH - 50) - 25;
            const topY = Math.min(yOpen, yClose);
            const bodyH = Math.max(8, Math.abs(yClose - yOpen)) * reveal;

            return (
              <g key={idx} opacity={reveal}>
                <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth={4} />
                <rect x={cx - 34} y={topY} width={68} height={bodyH} rx={6} fill={color} />
                <text
                  x={cx}
                  y={chartH - 2}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize={20}
                  fontFamily={EDITORIAL_FONTS.mono}
                >
                  {c.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </SceneShell>
  );
};
