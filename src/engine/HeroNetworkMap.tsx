import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Circle } from '@remotion/shapes';
import { Server } from 'lucide-react';
import type { BeatNetworkData, ReactionMood, ResolvedAssets } from '../types';
import {
  ExpressiveReactionPop,
  LiveNetworkPulses,
} from '../presets/MotionPrimitives';

interface HeroNetworkMapProps {
  data: BeatNetworkData;
  heroTitle: string;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
}

const NODE_POSITIONS = [
  { x: 340, y: 310, color: '#FF9900' },
  { x: 1580, y: 310, color: '#4285F4' },
  { x: 380, y: 790, color: '#00A4EF' },
  { x: 1540, y: 790, color: '#10B981' },
];

const HUB = { x: 960, y: 540 };

export const HeroNetworkMap: React.FC<HeroNetworkMapProps> = ({
  data,
  heroTitle,
  assets,
  reactionMood = 'tech',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Sequential node zoom-focus camera rig
  const ease = Easing.inOut(Easing.cubic);
  const KEY_T = [0, 35, 95, 160, 230, Math.max(240, durationInFrames)];
  const fx = interpolate(frame, KEY_T, [960, 620, 1280, 720, 960, 960], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fy = interpolate(frame, KEY_T, [540, 410, 420, 660, 540, 540], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const z = interpolate(frame, KEY_T, [1.14, 1.12, 1.12, 1.1, 1.0, 1.0], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const logos = assets?.logos ?? [];
  const cableProgress = interpolate(frame, [8, 52], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const hubSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const networkLines = logos.slice(0, 4).map((_, idx) => {
    const pos = NODE_POSITIONS[idx % NODE_POSITIONS.length];
    return { x1: pos.x, y1: pos.y, x2: HUB.x, y2: HUB.y, color: pos.color };
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#070B12',
        overflow: 'hidden',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 1920,
          height: 1080,
          transform: `translate(${960 - fx}px, ${540 - fy}px) scale(${z})`,
          transformOrigin: `${fx}px ${fy}px`,
        }}
      >
        <LiveNetworkPulses lines={networkLines} progress={cableProgress} />

        {/* Central Data Center Cutout Hub */}
        <div
          style={{
            position: 'absolute',
            left: HUB.x - 210,
            top: HUB.y - 145,
            width: 420,
            height: 290,
            borderRadius: 18,
            backgroundColor: '#0F172A',
            border: '4px solid #F8FAFC',
            boxShadow: '0 26px 60px rgba(0,0,0,0.75)',
            overflow: 'hidden',
            transform: `scale(${hubSpring})`,
          }}
        >
          {assets?.photo ? (
            <Img
              src={staticFile(assets.photo)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'contrast(1.1) saturate(0.9)',
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Circle radius={64} fill="#1E293B" stroke="#38BDF8" strokeWidth={4} />
            </div>
          )}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '10px 16px',
              backgroundColor: 'rgba(9, 13, 22, 0.88)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Server size={20} color="#38BDF8" />
            <span style={{ color: '#F8FAFC', fontSize: 20, fontWeight: 800 }}>
              {data.hubLabel ?? 'GLOBAL CLOUD BACKBONE'}
            </span>
          </div>
        </div>

        {/* Company Logo Nodes with staggered entrance & breathing */}
        {logos.slice(0, 4).map((logo, idx) => {
          const pos = NODE_POSITIONS[idx % NODE_POSITIONS.length];
          const nodeSpring = spring({
            frame: Math.max(0, frame - idx * 6),
            fps,
            config: { damping: 14, stiffness: 130 },
          });
          const breathe = 1 + Math.sin(frame * 0.06 + idx) * 0.02;
          return (
            <div
              key={logo.slug}
              style={{
                position: 'absolute',
                left: pos.x - 105,
                top: pos.y - 68,
                width: 210,
                height: 136,
                borderRadius: 16,
                backgroundColor: '#111827',
                border: `3px solid ${pos.color}`,
                boxShadow: '0 18px 40px rgba(0,0,0,0.65)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                transform: `scale(${nodeSpring * breathe})`,
              }}
            >
              <Img
                src={staticFile(logo.path)}
                style={{ maxWidth: 130, maxHeight: 68, objectFit: 'contain' }}
              />
              <span
                style={{
                  marginTop: 8,
                  fontSize: 16,
                  fontWeight: 800,
                  color: '#E2E8F0',
                  letterSpacing: 1.5,
                  textTransform: 'uppercase',
                }}
              >
                {logo.slug}
              </span>
            </div>
          );
        })}

        {/* Header Label */}
        <div style={{ position: 'absolute', top: 56, left: 90 }}>
          <div
            style={{
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: 3,
              color: '#38BDF8',
              textTransform: 'uppercase',
            }}
          >
            {heroTitle}
          </div>
          <div
            style={{
              fontSize: 42,
              fontWeight: 900,
              color: '#F8FAFC',
              marginTop: 6,
            }}
          >
            {data.title}
          </div>
        </div>

        {/* Expressive Reaction Cutout */}
        <ExpressiveReactionPop
          mood={reactionMood}
          delaySec={1.8}
          style={{ position: 'absolute', top: 52, right: 90 }}
        />
      </div>
    </AbsoluteFill>
  );
};
