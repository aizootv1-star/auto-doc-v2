import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

/**
 * Upgraded from lemo-opuscar/spreadsheet:
 * Generic office shell + formula bar typing (=SUM / =AUDIT) + column letters A/B/C/D + hidden column #### reveal.
 */
export const HeroForensicSheet: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    columns?: string[];
    rows?: string[][];
    flaggedCol?: number;
    flaggedNote?: string;
    formula?: string;
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'spreadsheet')];

  const cols = data?.columns ?? ['FISCAL YEAR', 'REVENUE', 'NET LOSS', 'AUDIT STATUS'];
  const rows = data?.rows ?? [
    ['FY 2021', '₹2,428 Cr', '-₹4,564 Cr', 'DELAYED'],
    ['FY 2022', '₹5,298 Cr', '-₹8,245 Cr', 'AUDITOR EXIT'],
    ['FY 2023+', 'UNFILED', 'INSOLVENCY', 'RED FLAG'],
  ];
  const flaggedCol = data?.flaggedCol ?? cols.length - 1;
  const formulaStr = data?.formula ?? '=AUDIT_FLAG(D2:D4, "MCA_FILING")';
  const typedLen = Math.floor(interpolate(frame, [4, 34], [0, formulaStr.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const unhideProgress = spring({ frame: Math.max(0, frame - 32), fps, config: { damping: 14, stiffness: 135 } });
  const flashOpacity = frame >= 34 && frame <= 41 ? interpolate(frame, [34, 41], [0.85, 0]) : 0;

  return (
    <SceneShell
      style="spreadsheet"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="FORENSIC SPREADSHEET"
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1520,
          backgroundColor: '#FFFFFF',
          border: '2px solid #C8C6BE',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: palette.cardShadow,
        }}
      >
        {/* Formula Bar Chrome */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '12px 20px',
            backgroundColor: '#F1F0EB',
            borderBottom: '1.5px solid #D4D2CA',
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 18,
          }}
        >
          <div style={{ padding: '4px 12px', backgroundColor: '#FFFFFF', border: '1px solid #C8C6BE', borderRadius: 6, fontWeight: 800, color: '#17120A' }}>
            D2:D4
          </div>
          <div style={{ color: '#64748B', fontWeight: 800 }}>fx</div>
          <div style={{ flex: 1, padding: '6px 14px', backgroundColor: '#FFFFFF', border: '1px solid #C8C6BE', borderRadius: 6, color: '#0F172A', fontWeight: 700 }}>
            {formulaStr.slice(0, typedLen)}
            {frame % 16 < 8 && typedLen < formulaStr.length ? '|' : ''}
          </div>
        </div>

        {/* Column Letters Bar (A, B, C, D) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `64px repeat(${cols.length}, 1fr)`,
            backgroundColor: '#E5E4DE',
            borderBottom: '1px solid #C8C6BE',
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 15,
            fontWeight: 700,
            color: '#475569',
            textAlign: 'center',
          }}
        >
          <div style={{ padding: '8px 0', borderRight: '1px solid #C8C6BE' }} />
          {cols.map((_, ci) => (
            <div key={ci} style={{ padding: '8px 0', borderRight: '1px solid #C8C6BE' }}>
              {String.fromCharCode(65 + ci)}
            </div>
          ))}
        </div>

        {/* Header Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `64px repeat(${cols.length}, 1fr)`,
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 19,
            fontWeight: 700,
          }}
        >
          <div style={{ padding: '18px 0', textAlign: 'center', backgroundColor: '#1E293B', borderRight: '1px solid rgba(255,255,255,0.12)' }}>1</div>
          {cols.map((col, ci) => (
            <div
              key={ci}
              style={{
                padding: '18px 22px',
                borderRight: '1px solid rgba(255,255,255,0.12)',
                backgroundColor: ci === flaggedCol ? '#DC2626' : 'transparent',
              }}
            >
              {col}
            </div>
          ))}
        </div>

        {/* Data Rows */}
        {rows.map((row, ri) => {
          const rowEnter = spring({ frame: Math.max(0, frame - (8 + ri * 6)), fps, config: { damping: 16, stiffness: 120 } });
          return (
            <div
              key={ri}
              style={{
                display: 'grid',
                gridTemplateColumns: `64px repeat(${cols.length}, 1fr)`,
                borderBottom: '1px solid #DAD9D3',
                backgroundColor: ri % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                opacity: rowEnter,
                transform: `translateY(${interpolate(rowEnter, [0, 1], [14, 0])}px)`,
              }}
            >
              <div
                style={{
                  padding: '22px 0',
                  textAlign: 'center',
                  backgroundColor: '#F1F0EB',
                  borderRight: '1px solid #DAD9D3',
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 16,
                  fontWeight: 700,
                  color: '#64748B',
                }}
              >
                {ri + 2}
              </div>
              {row.map((cell, ci) => {
                const isFlagged = ci === flaggedCol;
                const displayCell = isFlagged && unhideProgress < 0.35 ? '#####' : cell;
                return (
                  <div
                    key={ci}
                    style={{
                      padding: '22px',
                      fontFamily: isFlagged ? EDITORIAL_FONTS.mono : EDITORIAL_FONTS.display,
                      fontSize: 27,
                      fontWeight: isFlagged ? 900 : 700,
                      borderRight: '1px solid #DAD9D3',
                      color: isFlagged ? '#DC2626' : '#0F172A',
                      backgroundColor: isFlagged
                        ? `rgba(254, 226, 226, ${Math.min(1, unhideProgress + flashOpacity * 0.4)})`
                        : 'transparent',
                      outline: isFlagged && unhideProgress > 0.5 ? '3px solid #17120A' : 'none',
                      outlineOffset: -3,
                    }}
                  >
                    {displayCell}
                  </div>
                );
              })}
            </div>
          );
        })}

        {data?.flaggedNote && (
          <div
            style={{
              padding: '15px 24px',
              backgroundColor: '#FEF2F2',
              color: '#B91C1C',
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              opacity: unhideProgress,
            }}
          >
            ⚠ AUDIT NOTE: {data.flaggedNote}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
