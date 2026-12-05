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
import type { BeatNetworkData, ReactionMood, ResolvedAssets, ZoneMode } from '../types';
import {
  ExpressiveReactionPop,
  LiveNetworkPulses,
} from '../presets/MotionPrimitives';
import {
  EDITORIAL_FONTS,
  EDITORIAL_ZONES,
  resolveBeatZone,
} from '../theme/editorialTheme';

interface HeroNetworkMapProps {
  data: BeatNetworkData;
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
}

const NODE_POSITIONS = [
  { x: 350, y: 310, color: '#FF9900' },
  { x: 1570, y: 310, color: '#4285F4' },
  { x: 390, y: 780, color: '#00A4EF' },
  { x: 1530, y: 780, color: '#10B981' },
];

const HUB = { x: 960, y: 540 };

export const HeroNetworkMap: React.FC<HeroNetworkMapProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  reactionMood = 'tech',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'network')];

  // Sequential node zoom-focus camera rig within the Atlas zone
  const ease = Easing.inOut(Easing.cubic);
  const KEY_T = [0, 35, 95, 160, 230, Math.max(240, durationInFrames)];
  const fx = interpolate(frame, KEY_T, [960, 660, 1260, 740, 960, 960], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fy = interpolate(frame, KEY_T, [540, 420, 420, 650, 540, 540], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const z = interpolate(frame, KEY_T, [1.08, 1.09, 1.09, 1.07, 1.0, 1.0], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const logos = assets?.logos ?? [];
  const cableProgress = interpolate(frame, [10, 56], [0, 1], {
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
        overflow: 'hidden',
        fontFamily: EDITORIAL_FONTS.body,
      }}
    >
      {/* Subtle Atlas Map Contour Rings */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.35 }}
      >
        {[220, 380, 560, 760].map((r) => (
          <circle
            key={r}
            cx={960}
            cy={540}
            r={r}
            fill="none"
            stroke={palette.accentSecondary}
            strokeWidth={1.5}
            strokeDasharray="10 14"
          />
        ))}
      </svg>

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
            borderRadius: 20,
            backgroundColor: '#0F294A',
            border: '5px solid #FFFFFF',
            boxShadow: '0 26px 60px rgba(3, 12, 28, 0.65)',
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
              <Circle radius={64} fill="#1E3A5F" stroke="#38BDF8" strokeWidth={4} />
            </div>
          )}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '10px 16px',
              backgroundColor: 'rgba(11, 37, 69, 0.92)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Server size={20} color="#38BDF8" />
            <span
              style={{
                fontFamily: EDITORIAL_FONTS.mono,
                color: '#F8FAFC',
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              {data.hubLabel ?? 'GLOBAL CLOUD BACKBONE'}
            </span>
          </div>
        </div>

        {/* Brand-Colored Company Logo Nodes on Crisp Tactile White Cards */}
        {logos.slice(0, 4).map((logo, idx) => {
          const pos = NODE_POSITIONS[idx % NODE_POSITIONS.length];
          const nodeSpring = spring({
            frame: Math.max(0, frame - (18 + idx * 8)),
            fps,
            config: { damping: 14, stiffness: 130 },
          });
          const breathe = 1 + Math.sin(frame * 0.06 + idx) * 0.02;
          return (
            <div
              key={logo.slug}
              style={{
                position: 'absolute',
                left: pos.x - 110,
                top: pos.y - 72,
                width: 220,
                height: 144,
                borderRadius: 18,
                backgroundColor: '#FFFFFF',
                border: `4px solid ${pos.color}`,
                boxShadow: '0 20px 44px rgba(3, 12, 28, 0.45)',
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
                style={{ maxWidth: 136, maxHeight: 70, objectFit: 'contain' }}
              />
              <span
                style={{
                  marginTop: 8,
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 15,
                  fontWeight: 800,
                  color: '#0F172A',
                  letterSpacing: 1.4,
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
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: 3,
              color: palette.accentSecondary,
              textTransform: 'uppercase',
            }}
          >
            {heroTitle}
          </div>
          <div
            style={{
              fontFamily: EDITORIAL_FONTS.display,
              fontSize: 44,
              fontWeight: 900,
              color: palette.ink,
              marginTop: 6,
            }}
          >
            {data.title}
          </div>
        </div>

        {/* 3.0s Micro-Beat: Expressive Cutout Illustration */}
        <ExpressiveReactionPop
          mood={reactionMood}
          reactionPath={assets?.reaction}
          delaySec={2.6}
          style={{ position: 'absolute', top: 48, right: 86 }}
        />
      </div>
    </AbsoluteFill>
  );
};
