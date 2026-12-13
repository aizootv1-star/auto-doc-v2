import React, { useId } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig25D, MicroBeatZoom, useMicroBeat } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ChartMode, ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

interface Candle {
  label: string;
  open?: number;
  close?: number;
  high?: number;
  low?: number;
  value?: number;
}

export const HeroCandlestickWipe: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  chartMode?: ChartMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    ticker?: string;
    dropStat?: string;
    unit?: string;
    candles?: Candle[];
  };
}> = ({ heroTitle, zone, shellMode, chartMode, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const crashGradId = `crashGrad-${useId().replace(/:/g, '')}`;
  const isHindiHero = /[\u0900-\u097F]/.test(heroTitle || '');
  const isHindiTicker = /[\u0900-\u097F]/.test(data?.ticker ?? '');
  const { width, isVertical, padX, bottomSafe } = useViewportMetrics();
  const { isCutoutPhase } = useMicroBeat(2.0);
  const palette = useScenePalette(zone, 'candlestick', shellMode);

  const rawCandles: Candle[] = data?.candles?.length
    ? data.candles
    : [
        { label: 'Q1', open: 72, close: 84, high: 88, low: 70 },
        { label: 'Q2', open: 84, close: 98, high: 102, low: 82 },
        { label: 'Q3', open: 98, close: 62, high: 99, low: 56 },
        { label: 'Q4', open: 62, close: 26, high: 65, low: 20 },
        { label: 'NOW', open: 26, close: 6, high: 28, low: 3 },
      ];

  const dropStat = data?.dropStat ?? '-95% WIPEOUT';
  const statReveal = useWordReveal(dropStat, 0.55);

  const normalized = rawCandles.map((c) => {
    const close = Number.isFinite(c.close) ? Number(c.close) : Number(c.value ?? 0);
    const open = Number.isFinite(c.open) ? Number(c.open) : close;
    const high = Number.isFinite(c.high) ? Number(c.high) : Math.max(open, close);
    const low = Number.isFinite(c.low) ? Number(c.low) : Math.min(open, close);
    return { label: c.label, open, close, high, low };
  });

  // Auto-detect percentage / market-share trends vs stock OHLC
  const tickerUpper = (data?.ticker ?? '').toUpperCase();
  const isShareOrPct =
    rawCandles.some((c) => typeof c.value === 'number' && typeof c.open !== 'number') ||
    tickerUpper.includes('SHARE') ||
    tickerUpper.includes('%') ||
    dropStat.includes('->');
  const effectiveMode: ChartMode = chartMode ?? (isShareOrPct ? 'area-trend' : 'candles');

  // Dynamic data-aware vertical scaling (never hardcode /108)
  const allVals = normalized.flatMap((c) => [c.high, c.low, c.open, c.close]);
  const minRaw = Math.min(...allVals);
  const maxRaw = Math.max(...allVals);
  const span = Math.max(1, maxRaw - minRaw);
  const domainMin = minRaw >= 0 ? Math.max(0, minRaw - span * 0.22) : minRaw - span * 0.15;
  const domainMax = maxRaw + span * 0.22;
  const domainSpan = Math.max(1, domainMax - domainMin);

  const W = isVertical ? Math.max(920, width) : 1920;
  const H = isVertical ? 760 : bottomSafe > 100 ? 610 : 690;
  const topPad = 48;
  const bottomPad = isVertical ? 96 : 74;
  const plotH = H - topPad - bottomPad;
  const valToY = (v: number) => topPad + plotH - ((v - domainMin) / domainSpan) * plotH;

  const slotW = W / Math.max(1, normalized.length);
  const ptsArr = normalized.map((c, i) => ({
    x: i * slotW + slotW * 0.5,
    y: valToY(c.close),
    c,
  }));
  const polyPts = ptsArr.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    ptsArr.length > 0
      ? `M ${ptsArr[0].x},${topPad + plotH} L ${ptsArr.map((p) => `${p.x},${p.y}`).join(' L ')} L ${
          ptsArr[ptsArr.length - 1].x
        },${topPad + plotH} Z`
      : '';

  const lineReveal = interpolate(frame, [6, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rawUnit = String(data?.unit ?? (isShareOrPct ? '%' : '')).trim();
  const unitSuffix =
    rawUnit.length > 5
      ? ''
      : !rawUnit
      ? ''
      : /^[%+]/.test(rawUnit)
      ? rawUnit
      : ` ${rawUnit}`;

  return (
    <SceneShell
      style="candlestick"
      zone={zone}
      shellMode={shellMode ?? 'dark-cinema'}
      heroTitle={heroTitle}
      badgeText={data?.ticker ?? 'TREND AUDIT'}
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <CameraRig25D zoomPunch={1.06} tiltDeg={0.8}>
        <MicroBeatZoom peakScale={1.05}>
          <div
            style={{
              width: '100%',
              height: '100%',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              paddingBottom: bottomSafe + (isVertical ? 28 : 0),
            }}
          >
            {/* Top crisp title + giant stat */}
            <div
              style={{
                position: 'absolute',
                left: padX,
                right: padX,
                top: isVertical ? 76 : 44,
                display: 'flex',
                flexDirection: isVertical ? 'column' : 'row',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: isVertical ? 14 : 32,
                zIndex: 6,
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: EDITORIAL_FONTS.mono,
                    fontSize: 20,
                    fontWeight: 800,
                    color: palette.accentSecondary,
                    letterSpacing: isHindiTicker ? 0 : 3,
                    marginBottom: 10,
                  }}
                >
                  {data?.ticker ?? 'MARKET TREND'}
                </div>
                <div
                  style={{
                    fontFamily: EDITORIAL_FONTS.poster,
                    fontSize: isVertical ? 58 : 72,
                    lineHeight: isHindiHero ? 1.24 : 0.96,
                    color: '#F8FAFC',
                    textTransform: isHindiHero ? 'none' : 'uppercase',
                    maxWidth: isVertical ? '100%' : 920,
                  }}
                >
                  {heroTitle}
                </div>
              </div>

              <div
                style={{
                  textAlign: isVertical ? 'left' : 'right',
                  transform: `scale(${interpolate(statReveal, [0, 1], [0.85, 1]) * (isCutoutPhase ? 1.03 : 1)})`,
                  opacity: statReveal,
                }}
              >
                <div
                  style={{
                    fontFamily: EDITORIAL_FONTS.poster,
                    fontSize: isVertical ? 78 : 112,
                    lineHeight: 0.9,
                    color: palette.danger,
                    textShadow: '0 14px 36px rgba(0,0,0,0.65)',
                  }}
                >
                  {dropStat}
                </div>
              </div>
            </div>

            <svg width={width} height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" style={{ width: '100%', height: H }}>
            <defs>
              <linearGradient id={crashGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.danger} stopOpacity={0.42} />
                <stop offset="100%" stopColor={palette.danger} stopOpacity={0.02} />
              </linearGradient>
            </defs>

            {/* Horizontal subtle reference guide lines */}
            {[0.25, 0.5, 0.75, 1].map((r, idx) => {
              const gy = topPad + plotH * r;
              return (
                <line
                  key={idx}
                  x1={60}
                  y1={gy}
                  x2={W - 60}
                  y2={gy}
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth={1.5}
                  strokeDasharray="8 8"
                />
              );
            })}

            {effectiveMode === 'area-trend' ? (
              <>
                <path d={areaPath} fill={`url(#${crashGradId})`} opacity={lineReveal} />
                <polyline
                  points={polyPts}
                  fill="none"
                  stroke={palette.danger}
                  strokeWidth={8}
                  strokeDasharray={3200}
                  strokeDashoffset={3200 * (1 - lineReveal)}
                />
                {ptsArr.map((p, idx) => {
                  const ptSpring = spring({
                    frame: Math.max(0, frame - idx * 7),
                    fps,
                    config: { damping: 14, stiffness: 140 },
                  });
                  return (
                    <g key={idx} opacity={ptSpring}>
                      <circle cx={p.x} cy={p.y} r={14} fill={palette.danger} stroke="#F8FAFC" strokeWidth={4} />
                      <text
                        x={p.x}
                        y={p.y - 24}
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize={32}
                        fontWeight={900}
                        fontFamily={EDITORIAL_FONTS.poster}
                      >
                        {`${p.c.close}${unitSuffix}`}
                      </text>
                      <text
                        x={p.x}
                        y={H - (isVertical ? 36 : 18)}
                        textAnchor="middle"
                        fill={palette.mutedInk}
                        fontSize={isVertical ? 30 : 26}
                        fontWeight={800}
                        fontFamily={EDITORIAL_FONTS.mono}
                      >
                        {p.c.label}
                      </text>
                    </g>
                  );
                })}
              </>
            ) : (
              <>
                {ptsArr.map((p, idx) => {
                  const c = p.c;
                  const delay = idx * 7;
                  const reveal = spring({
                    frame: Math.max(0, frame - delay),
                    fps,
                    config: { damping: 14, stiffness: 130 },
                  });
                  const isUp = c.close >= c.open;
                  const color = isUp ? palette.emerald : palette.danger;
                  const yHigh = valToY(c.high);
                  const yLow = valToY(c.low);
                  const yOpen = valToY(c.open);
                  const yClose = valToY(c.close);
                  const topY = Math.min(yOpen, yClose);
                  const bodyH = Math.max(14, Math.abs(yClose - yOpen)) * reveal;

                  return (
                    <g key={idx} opacity={reveal}>
                      <line x1={p.x} y1={yHigh} x2={p.x} y2={yLow} stroke={color} strokeWidth={6} />
                      <rect x={p.x - 52} y={topY} width={104} height={bodyH} rx={6} fill={color} />
                      <text
                        x={p.x}
                        y={topY - 14}
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize={24}
                        fontWeight={800}
                        fontFamily={EDITORIAL_FONTS.mono}
                      >
                        {`${c.close}${unitSuffix}`}
                      </text>
                      <text
                        x={p.x}
                        y={H - (isVertical ? 36 : 18)}
                        textAnchor="middle"
                        fill={palette.mutedInk}
                        fontSize={isVertical ? 28 : 24}
                        fontWeight={800}
                        fontFamily={EDITORIAL_FONTS.mono}
                      >
                        {c.label}
                      </text>
                    </g>
                  );
                })}
                <polyline
                  points={polyPts}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={5}
                  strokeDasharray={3200}
                  strokeDashoffset={3200 * (1 - lineReveal)}
                />
              </>
            )}
          </svg>
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
