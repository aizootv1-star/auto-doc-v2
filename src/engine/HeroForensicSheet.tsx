import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroForensicSheet: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    columns?: string[];
    rows?: string[][];
    flaggedCol?: number;
    flaggedNote?: string;
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'spreadsheet')];

  const cols = data?.columns ?? ['FISCAL YEAR', 'REVENUE', 'NET LOSS', 'HIDDEN DEBT'];
  const rows = data?.rows ?? [
    ['FY 2021', '₹2,428 Cr', '-₹4,564 Cr', '₹1,120 Cr'],
    ['FY 2022', '₹5,298 Cr', '-₹8,245 Cr', '₹3,890 Cr'],
    ['FY 2023', 'DELAYED', 'AUDIT FLAG', '₹9,800 Cr'],
  ];
  const flaggedCol = data?.flaggedCol ?? cols.length - 1;
  const revealFlag = spring({ frame: Math.max(0, frame - 24), fps, config: { damping: 14, stiffness: 130 } });

  return (
    <SceneShell
      style="spreadsheet"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="FORENSIC AUDIT SHEET"
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1520,
          backgroundColor: '#FFFFFF',
          border: `2px solid ${palette.cardBorder}`,
          borderRadius: 18,
          overflow: 'hidden',
          boxShadow: palette.cardShadow,
        }}
      >
        {/* Spreadsheet Header */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols.length}, 1fr)`,
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
            fontFamily: EDITORIAL_FONTS.mono,
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          {cols.map((col, ci) => (
            <div
              key={ci}
              style={{
                padding: '20px 24px',
                borderRight: '1px solid rgba(255,255,255,0.12)',
                backgroundColor: ci === flaggedCol ? 'rgba(220, 38, 38, 0.85)' : 'transparent',
              }}
            >
              {col}
            </div>
          ))}
        </div>

        {/* Rows */}
        {rows.map((row, ri) => {
          const rowEnter = spring({ frame: Math.max(0, frame - (8 + ri * 7)), fps, config: { damping: 16, stiffness: 120 } });
          return (
            <div
              key={ri}
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${cols.length}, 1fr)`,
                borderBottom: '1px solid #E2E8F0',
                backgroundColor: ri % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                opacity: rowEnter,
                transform: `translateY(${interpolate(rowEnter, [0, 1], [16, 0])}px)`,
              }}
            >
              {row.map((cell, ci) => {
                const isFlagged = ci === flaggedCol;
                return (
                  <div
                    key={ci}
                    style={{
                      padding: '24px',
                      fontFamily: isFlagged ? EDITORIAL_FONTS.mono : EDITORIAL_FONTS.display,
                      fontSize: 28,
                      fontWeight: isFlagged ? 900 : 700,
                      borderRight: '1px solid #E2E8F0',
                      color: isFlagged ? '#DC2626' : '#0F172A',
                      backgroundColor: isFlagged ? `rgba(254, 226, 226, ${revealFlag})` : 'transparent',
                    }}
                  >
                    {isFlagged ? (
                      <span style={{ opacity: revealFlag }}>{cell}</span>
                    ) : (
                      cell
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}

        {data?.flaggedNote && (
          <div
            style={{
              padding: '16px 24px',
              backgroundColor: '#FEF2F2',
              color: '#B91C1C',
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              opacity: revealFlag,
            }}
          >
            ⚠ AUDIT NOTE: {data.flaggedNote}
          </div>
        )}
      </div>
    </SceneShell>
  );
};
