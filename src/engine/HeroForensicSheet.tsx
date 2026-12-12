import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

export const HeroForensicSheet: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    columns?: string[];
    rows?: string[][];
    flaggedCol?: number;
    flaggedNote?: string;
    formula?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isVertical, padX } = useViewportMetrics();
  const palette = useScenePalette(zone, 'spreadsheet');

  const cols = data?.columns ?? ['METRIC', 'PERIOD A', 'PERIOD B', 'STATUS'];
  const rows = data?.rows ?? [
    ['BASELINE', '100%', '100%', 'RECORDED'],
    ['CURRENT', '—', '—', 'UNDER AUDIT'],
  ];
  const flaggedCol = data?.flaggedCol ?? cols.length - 1;
  const formulaStr = data?.formula ?? '=AUDIT_FLAG(D2:D4, "PRIMARY_FILING")';
  const typedLen = Math.floor(interpolate(frame, [4, 30], [0, formulaStr.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const unhideRev = useWordReveal(rows[rows.length - 1]?.[flaggedCol] ?? 'FLAG', 0.55);

  return (
    <SceneShell
      style="spreadsheet"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="LEDGER AUDIT"
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage={!isVertical}
    >
      <div style={{ width: '100%', padding: isVertical ? 0 : `0 ${padX}px`, display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Formula Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            backgroundColor: '#FFFFFF',
            border: '2px solid #CBD5E1',
            borderRadius: 10,
            padding: isVertical ? '12px 16px' : '14px 24px',
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: isVertical ? 20 : 26,
            fontWeight: 800,
          }}
        >
          <span style={{ color: palette.danger, fontStyle: 'italic' }}>fx</span>
          <span style={{ color: '#0F172A' }}>{formulaStr.slice(0, typedLen)}</span>
        </div>

        {/* Full-Width Forensic Table */}
        <div
          style={{
            width: '100%',
            backgroundColor: '#FFFFFF',
            border: '3px solid #0F172A',
            borderRadius: 12,
            overflow: 'hidden',
            boxShadow: palette.cardShadow,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${cols.length}, 1fr)`,
              backgroundColor: '#0F172A',
              color: '#F8FAFC',
              padding: isVertical ? '14px 16px' : '18px 24px',
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: isVertical ? 16 : 22,
              fontWeight: 800,
            }}
          >
            {cols.map((c, i) => (
              <div key={i}>{c}</div>
            ))}
          </div>
          {rows.map((r, ri) => {
            const rowEnter = spring({ frame: Math.max(0, frame - ri * 6), fps, config: { damping: 16, stiffness: 120 } });
            return (
              <div
                key={ri}
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${cols.length}, 1fr)`,
                  padding: isVertical ? '18px 16px' : '24px 24px',
                  borderTop: '2px solid #E2E8F0',
                  fontFamily: EDITORIAL_FONTS.display,
                  fontSize: isVertical ? 22 : 32,
                  fontWeight: 800,
                  opacity: rowEnter,
                  backgroundColor: ri === rows.length - 1 ? '#FEF2F2' : '#FFFFFF',
                }}
              >
                {r.map((cell, ci) => {
                  const isFlagged = ci === flaggedCol;
                  const val = isFlagged && unhideRev < 0.35 ? '######' : cell;
                  return (
                    <div key={ci} style={{ color: isFlagged ? '#DC2626' : '#0F172A' }}>
                      {val}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {data?.flaggedNote && (
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, fontWeight: 800, color: palette.danger }}>
            AUDIT FLAG: {data.flaggedNote}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
