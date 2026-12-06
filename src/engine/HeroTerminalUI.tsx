import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

/**
 * Upgraded from Liamrjohnston/terminal-inserts + haidrrrry/claude-remotion-skill:
 * Character-by-character typed command line with blinking caret + staggered multi-property log output.
 */
export const HeroTerminalUI: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  sourceCitation?: string;
  data?: {
    windowTitle?: string;
    lines?: string[];
  };
}> = ({ heroTitle, zone, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  const lines = data?.lines ?? [
    '$ audit-cli inspect --entity=corp_ledger',
    '[WARN] Revenue recognition mismatch detected',
    '[ERR]  Loan covenant breached: $1.2B Term Loan B',
    '[STAT] Valuation revised: $22B -> <$1B',
  ];

  const cmd = lines[0] ?? '$ inspect';
  const typedCount = Math.floor(interpolate(frame, [6, 30], [0, cmd.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));

  return (
    <SceneShell
      style="terminal"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="SYSTEM LOGS"
      sourceCitation={sourceCitation}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 1420,
          backgroundColor: '#0D1117',
          border: '2px solid #30363D',
          borderRadius: 18,
          overflow: 'hidden',
          boxShadow: '0 28px 60px rgba(0,0,0,0.55)',
          transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px) scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
          opacity: enter,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '16px 22px',
            backgroundColor: '#161B22',
            borderBottom: '1px solid #30363D',
          }}
        >
          <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#FF5F56' }} />
          <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#FFBD2E' }} />
          <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#27C93F' }} />
          <span style={{ marginLeft: 14, fontFamily: EDITORIAL_FONTS.mono, fontSize: 16, color: '#8B949E' }}>
            {data?.windowTitle ?? 'forensic-ledger — bash'}
          </span>
        </div>
        <div style={{ padding: '32px 38px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Typed Command Line */}
          <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 27, color: '#38BDF8', fontWeight: 700 }}>
            {cmd.slice(0, typedCount)}
            {frame % 18 < 9 ? '█' : ' '}
          </div>

          {/* Staggered Output Lines */}
          {lines.slice(1).map((line, i) => {
            const lineSpring = spring({ frame: Math.max(0, frame - (30 + i * 9)), fps, config: { damping: 16, stiffness: 130 } });
            const color = line.includes('[ERR]')
              ? '#F87171'
              : line.includes('[WARN]')
                ? '#FBBF24'
                : '#34D399';
            return (
              <div
                key={i}
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 25,
                  color,
                  opacity: lineSpring,
                  transform: `translateY(${interpolate(lineSpring, [0, 1], [16, 0])}px)`,
                }}
              >
                {line}
              </div>
            );
          })}
        </div>
      </div>
    </SceneShell>
  );
};
