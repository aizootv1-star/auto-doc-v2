import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell } from './SceneShell';

/**
 * Upgraded from lemo-opuscar/visual-investigation + claude-video-skills/explainer-news-noir:
 * Monochrome evidence photo + spotlight radial mask + crosshair lock ring + T+ event clock + #FF4A2E links.
 */
export const HeroEvidenceBoard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    nodes?: Array<{ title: string; detail: string }>;
    clockTag?: string;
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
  const ringDraw = interpolate(frame, [8, 28], [264, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneShell
      style="evidence"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.clockTag ?? 'T+04:12 • EVIDENCE BOARD'}
      sourceCitation={sourceCitation}
    >
      <div style={{ width: '100%', maxWidth: 1540, height: 640, position: 'relative' }}>
        {/* Red Investigation Strings (#FF4A2E visual-investigation accent) */}
        <svg width={1540} height={640} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <line
            x1={320}
            y1={280}
            x2={interpolate(stringDraw, [0, 1], [320, 770])}
            y2={interpolate(stringDraw, [0, 1], [280, 170])}
            stroke="#FF4A2E"
            strokeWidth={3.5}
            strokeDasharray="10 6"
          />
          <line
            x1={770}
            y1={170}
            x2={interpolate(stringDraw, [0, 1], [770, 1220])}
            y2={interpolate(stringDraw, [0, 1], [170, 340])}
            stroke="#FF4A2E"
            strokeWidth={3.5}
            strokeDasharray="10 6"
          />
        </svg>

        {/* Pinned Monochrome Evidence Photo with Spotlight & Crosshair Ring */}
        {assets?.photo && (
          <div
            style={{
              position: 'absolute',
              left: 72,
              top: 105,
              width: 450,
              backgroundColor: '#141619',
              padding: 12,
              border: '1.5px solid #2E3238',
              borderRadius: 10,
              transform: 'rotate(-2.2deg)',
              boxShadow: '0 22px 45px rgba(0,0,0,0.65)',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'relative', width: '100%', height: 300, overflow: 'hidden', borderRadius: 6 }}>
              <Img
                src={staticFile(assets.photo)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  filter: 'grayscale(1) contrast(1.22) brightness(0.92)',
                }}
              />
              {/* Spotlight Dimming Mask */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'radial-gradient(circle at 52% 48%, transparent 28%, rgba(11,12,14,0.72) 75%)',
                }}
              />
              {/* Clockwise Target Lock-on Ring */}
              <svg width={120} height={120} style={{ position: 'absolute', left: 170, top: 88 }}>
                <circle
                  cx={60}
                  cy={60}
                  r={42}
                  fill="none"
                  stroke="#FF4A2E"
                  strokeWidth={3}
                  strokeDasharray="264"
                  strokeDashoffset={ringDraw}
                />
                <line x1={60} y1={10} x2={60} y2={24} stroke="#FF4A2E" strokeWidth={2} />
                <line x1={60} y1={96} x2={60} y2={110} stroke="#FF4A2E" strokeWidth={2} />
              </svg>
            </div>
          </div>
        )}

        {/* Evidence Cards (Multi-property staggered entrance) */}
        {nodes.slice(0, 3).map((n, i) => {
          const pop = spring({ frame: Math.max(0, frame - (10 + i * 7)), fps, config: { damping: 14, stiffness: 120 } });
          const positions = [
            { left: 580, top: 60, rot: '1.2deg' },
            { left: 1020, top: 200, rot: '-1.5deg' },
            { left: 560, top: 370, rot: '0.8deg' },
          ][i];
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: positions.left,
                top: positions.top,
                width: 420,
                backgroundColor: '#141619',
                border: '1.5px solid #2E3238',
                borderLeft: '5px solid #FF4A2E',
                borderRadius: 12,
                padding: '22px 26px',
                transform: `rotate(${positions.rot}) translateY(${interpolate(pop, [0, 1], [24, 0])}px) scale(${interpolate(pop, [0, 1], [0.94, 1])})`,
                opacity: pop,
                boxShadow: '0 20px 44px rgba(0,0,0,0.55)',
              }}
            >
              <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 15, color: '#FF4A2E', fontWeight: 800 }}>
                EXHIBIT #{i + 1} · {n.title}
              </div>
              <div style={{ fontSize: 24, color: '#ECEAE4', fontWeight: 700, marginTop: 8 }}>{n.detail}</div>
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};
