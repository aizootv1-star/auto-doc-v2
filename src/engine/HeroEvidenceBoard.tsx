import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

export const HeroEvidenceBoard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    nodes?: Array<{ title: string; detail: string }>;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nodes = data?.nodes ?? [
    { title: 'SHELL ENTITIES', detail: 'Offshore routing flagged' },
    { title: 'BOARD EXIT', detail: 'Auditors resigned mid-term' },
    { title: 'DEBT DEFAULT', detail: 'Lenders triggered covenants' },
  ];

  const stringDraw = interpolate(frame, [14, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneShell
      style="evidence"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="INVESTIGATION BOARD"
      sourceCitation={sourceCitation}
    >
      <div style={{ width: '100%', maxWidth: 1540, height: 640, position: 'relative' }}>
        {/* Red Investigation Strings */}
        <svg width={1540} height={640} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <line
            x1={320}
            y1={280}
            x2={interpolate(stringDraw, [0, 1], [320, 770])}
            y2={interpolate(stringDraw, [0, 1], [280, 170])}
            stroke="#EF4444"
            strokeWidth={4}
            strokeDasharray="10 6"
          />
          <line
            x1={770}
            y1={170}
            x2={interpolate(stringDraw, [0, 1], [770, 1220])}
            y2={interpolate(stringDraw, [0, 1], [170, 340])}
            stroke="#EF4444"
            strokeWidth={4}
            strokeDasharray="10 6"
          />
        </svg>

        {/* Pinned Photo */}
        {assets?.photo && (
          <div
            style={{
              position: 'absolute',
              left: 80,
              top: 110,
              width: 440,
              backgroundColor: '#F8FAFC',
              padding: 14,
              borderRadius: 10,
              transform: 'rotate(-3deg)',
              boxShadow: '0 22px 45px rgba(0,0,0,0.55)',
            }}
          >
            <Img src={staticFile(assets.photo)} style={{ width: '100%', height: 290, objectFit: 'cover', borderRadius: 6 }} />
          </div>
        )}

        {/* Evidence Cards */}
        {nodes.slice(0, 3).map((n, i) => {
          const pop = spring({ frame: Math.max(0, frame - (10 + i * 9)), fps, config: { damping: 14, stiffness: 120 } });
          const positions = [
            { left: 580, top: 60, rot: '1.5deg' },
            { left: 1020, top: 200, rot: '-2deg' },
            { left: 560, top: 370, rot: '1deg' },
          ][i];
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: positions.left,
                top: positions.top,
                width: 420,
                backgroundColor: '#1E222A',
                border: '2px solid rgba(239,68,68,0.5)',
                borderRadius: 14,
                padding: '22px 26px',
                transform: `rotate(${positions.rot}) scale(${pop})`,
                opacity: pop,
                boxShadow: '0 20px 44px rgba(0,0,0,0.5)',
              }}
            >
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 16, color: '#F87171', fontWeight: 800 }}>
                EXHIBIT #{i + 1} — {n.title}
              </div>
              <div style={{ fontSize: 24, color: '#F8FAFC', fontWeight: 700, marginTop: 8 }}>{n.detail}</div>
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};
