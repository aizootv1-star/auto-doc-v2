import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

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
          transform: `scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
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
        <div style={{ padding: '32px 38px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {lines.map((line, i) => {
            const lineOp = interpolate(frame, [8 + i * 10, 16 + i * 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const color = line.includes('[ERR]')
              ? '#F87171'
              : line.includes('[WARN]')
                ? '#FBBF24'
                : line.startsWith('$')
                  ? '#38BDF8'
                  : '#34D399';
            return (
              <div key={i} style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 26, color, opacity: lineOp }}>
                {line}
              </div>
            );
          })}
        </div>
      </div>
    </SceneShell>
  );
};
