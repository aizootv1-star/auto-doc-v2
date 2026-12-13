import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { BeatNetworkData, ReactionMood, ResolvedAssets, ZoneMode } from '../types';
import { LiveNetworkPulses } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

interface HeroNetworkMapProps {
  data: BeatNetworkData;
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
  sourceCitation?: string;
}

export const HeroNetworkMap: React.FC<HeroNetworkMapProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  sourceCitation,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { width, height, isVertical } = useViewportMetrics();
  const palette = useScenePalette(zone, 'network');
  const logos = assets?.logos ?? [];
  const hubReveal = useWordReveal(data.hubLabel ?? data.title, 0.3);

  const lineProg = interpolate(frame, [6, Math.max(30, durationInFrames * 0.5)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cx = width / 2;
  const cy = height * 0.48;
  const rx = width * (isVertical ? 0.31 : 0.35);
  const ry = height * (isVertical ? 0.2 : 0.24);
  const nodePositions = [
    { x: cx - rx, y: cy - ry, color: '#FF9900' },
    { x: cx + rx, y: cy - ry, color: '#38BDF8' },
    { x: cx - rx, y: cy + ry, color: '#10B981' },
    { x: cx + rx, y: cy + ry, color: '#F59E0B' },
  ];

  return (
    <SceneShell
      style="network"
      zone={zone}
      heroTitle={heroTitle}
      badgeText="ENTITY NETWORK"
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }}>
          {nodePositions.map((p, i) => (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={p.x}
              y2={p.y}
              stroke={p.color}
              strokeWidth={4}
              strokeDasharray={1200}
              strokeDashoffset={1200 * (1 - lineProg)}
              opacity={0.75}
            />
          ))}
        </svg>

        <LiveNetworkPulses
          lines={nodePositions.map((p) => ({ x1: cx, y1: cy, x2: p.x, y2: p.y, color: p.color }))}
          progress={lineProg}
        />

        {/* Central Hub */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '48%',
            transform: `translate(-50%, -50%) scale(${interpolate(hubReveal, [0, 1], [0.85, 1])})`,
            textAlign: 'center',
            width: isVertical ? '76%' : undefined,
          }}
        >
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: isVertical ? 68 : 92,
              lineHeight: /[\u0900-\u097F]/.test(data.hubLabel ?? data.title ?? '') ? 1.24 : 0.94,
              color: palette.accent,
              textTransform: /[\u0900-\u097F]/.test(data.hubLabel ?? data.title ?? '') ? 'none' : 'uppercase',
            }}
          >
            {data.hubLabel ?? data.title}
          </div>
          {data.subtitle && (
            <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: isVertical ? 22 : 24, color: palette.ink, marginTop: 10 }}>
              {data.subtitle}
            </div>
          )}
        </div>

        {/* Connected Brand Nodes */}
        {nodePositions.map((pos, idx) => {
          const lg = logos[idx];
          if (!lg) return null;
          return (
            <div
              key={lg.slug}
              style={{
                position: 'absolute',
                left: pos.x - 44,
                top: pos.y - 44,
                width: 88,
                height: 88,
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: `4px solid ${pos.color}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img src={staticFile(lg.path)} style={{ width: 52, height: 52, objectFit: 'contain' }} />
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};
