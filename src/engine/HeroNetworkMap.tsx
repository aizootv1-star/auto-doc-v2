import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { BeatNetworkData, ReactionMood, ResolvedAssets, ZoneMode } from '../types';
import { LiveNetworkPulses } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import { SceneShell, useWordReveal } from './SceneShell';

interface HeroNetworkMapProps {
  data: BeatNetworkData;
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
  sourceCitation?: string;
}

const NODE_POSITIONS = [
  { x: 280, y: 260, color: '#FF9900' },
  { x: 1640, y: 260, color: '#38BDF8' },
  { x: 340, y: 660, color: '#10B981' },
  { x: 1580, y: 660, color: '#F59E0B' },
];

export const HeroNetworkMap: React.FC<HeroNetworkMapProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  sourceCitation,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'network')];
  const logos = assets?.logos ?? [];
  const hubReveal = useWordReveal(data.hubLabel ?? data.title, 0.35);

  const lineProg = interpolate(frame, [6, Math.max(30, durationInFrames * 0.5)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
        <svg width={1920} height={860} viewBox="0 0 1920 860" style={{ width: '100%', height: '100%' }}>
          {NODE_POSITIONS.map((p, i) => (
            <line
              key={i}
              x1={960}
              y1={430}
              x2={p.x}
              y2={p.y}
              stroke={p.color}
              strokeWidth={4}
              strokeDasharray={900}
              strokeDashoffset={900 * (1 - lineProg)}
              opacity={0.75}
            />
          ))}
        </svg>

        <LiveNetworkPulses
          lines={NODE_POSITIONS.map((p) => ({ x1: 960, y1: 430, x2: p.x, y2: p.y, color: p.color }))}
          progress={lineProg}
        />

        {/* Central Hub */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: `translate(-50%, -50%) scale(${interpolate(hubReveal, [0, 1], [0.85, 1])})`,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.poster,
              fontSize: 92,
              lineHeight: 0.94,
              color: palette.accent,
              textTransform: 'uppercase',
            }}
          >
            {data.hubLabel ?? data.title}
          </div>
          {data.subtitle && (
            <div style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 24, color: palette.ink, marginTop: 10 }}>
              {data.subtitle}
            </div>
          )}
        </div>

        {/* Connected Brand Nodes */}
        {NODE_POSITIONS.map((pos, idx) => {
          const lg = logos[idx];
          if (!lg) return null;
          return (
            <div
              key={lg.slug}
              style={{
                position: 'absolute',
                left: pos.x - 48,
                top: pos.y - 48,
                width: 96,
                height: 96,
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: `4px solid ${pos.color}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img src={staticFile(lg.path)} style={{ width: 58, height: 58, objectFit: 'contain' }} />
            </div>
          );
        })}
      </div>
    </SceneShell>
  );
};
