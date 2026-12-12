import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useViewportMetrics, useWordReveal } from './SceneShell';

const TerminalLogLine: React.FC<{ line: string; index: number; isVertical: boolean }> = ({ line, index, isVertical }) => {
  const rev = useWordReveal(line, 0.45 + index * 0.35);
  const col = line.includes('[ERR]') ? '#F87171' : line.includes('[WARN]') ? '#FBBF24' : '#34D399';
  return (
    <div
      style={{
        fontSize: isVertical ? 26 : 38,
        fontWeight: 700,
        color: col,
        opacity: rev,
        transform: `translateY(${interpolate(rev, [0, 1], [16, 0])}px)`,
        wordBreak: 'break-word',
      }}
    >
      {line}
    </div>
  );
};

export const HeroTerminalUI: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    windowTitle?: string;
    lines?: string[];
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { isVertical, padX, bottomSafe } = useViewportMetrics();
  const lines = data?.lines ?? [
    '$ audit-cli inspect --record=verified',
    '[OK] Primary trace active',
    '[WARN] Threshold anomaly logged',
  ];
  const cmd = lines[0] ?? '$ inspect';
  const typedCount = Math.floor(
    interpolate(frame, [4, 28], [0, cmd.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );

  return (
    <SceneShell
      style="terminal"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.windowTitle ?? 'SYSTEM LOG'}
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(13, 17, 23, 0.92)',
          padding: `${isVertical ? 84 : 64}px ${padX}px ${bottomSafe}px`,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: isVertical ? 22 : 28,
          fontFamily: EDITORIAL_FONTS.mono,
        }}
      >
        <div style={{ fontSize: isVertical ? 30 : 44, fontWeight: 800, color: '#38BDF8', wordBreak: 'break-word' }}>
          {cmd.slice(0, typedCount)}
          <span style={{ opacity: frame % 20 < 10 ? 1 : 0 }}>_</span>
        </div>
        {lines.slice(1).map((ln, idx) => (
          <TerminalLogLine key={idx} line={ln} index={idx} isVertical={isVertical} />
        ))}
      </div>
    </SceneShell>
  );
};
