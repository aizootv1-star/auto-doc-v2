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
  { x: 320, y: 315, color: '#FF9900' },
  { x: 1600, y: 315, color: '#4285F4' },
  { x: 340, y: 740, color: '#00A4EF' },
  { x: 1580, y: 740, color: '#76B900' },
];

const HUB = { x: 960, y: 520 };

const SLUG_LABELS: Record<string, string> = {
  amazonaws: 'AWS',
  aws: 'AWS',
  googlecloud: 'Google Cloud',
  microsoft: 'Azure',
  microsoftazure: 'Azure',
  nvidia: 'NVIDIA',
};

export const HeroNetworkMap: React.FC<HeroNetworkMapProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  reactionMood = 'tech',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'network')];

  const logos = assets?.logos ?? [];
  const cableProgress = interpolate(frame, [8, 44], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const hubSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const activeNodeIdx = Math.floor(frame / Math.max(1, Math.round(fps * 1.1))) % Math.max(1, Math.min(4, logos.length));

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
            frame: Math.max(0, frame - (12 + idx * 6)),
            fps,
            config: { damping: 14, stiffness: 140 },
          });
          const isActive = idx === activeNodeIdx;
          const activeScale = isActive ? 1.07 : 1.0;
          const breathe = 1 + Math.sin(frame * 0.06 + idx) * 0.015;
          const displayLabel = SLUG_LABELS[logo.slug.toLowerCase()] ?? logo.slug;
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
                boxShadow: isActive
                  ? `0 0 0 6px ${pos.color}44, 0 22px 48px rgba(3, 12, 28, 0.55)`
                  : '0 20px 44px rgba(3, 12, 28, 0.45)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                transform: `scale(${nodeSpring * breathe * activeScale})`,
              }}
            >
              <Img
                src={staticFile(logo.path)}
                style={{ width: 64, height: 64, objectFit: 'contain' }}
              />
              <span
                style={{
                  marginTop: 8,
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 15,
                  fontWeight: 800,
                  color: '#0F172A',
                  letterSpacing: 1.2,
                  textTransform: 'uppercase',
                }}
              >
                {displayLabel}
              </span>
            </div>
          );
        })}

        {/* Header Label */}
        <div style={{ position: 'absolute', top: 48, left: 88 }}>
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

        {/* 1.8s Micro-Beat: Expressive Cutout Illustration */}
        <ExpressiveReactionPop
          mood={reactionMood}
          reactionPath={assets?.reaction}
          delaySec={1.8}
          style={{ position: 'absolute', top: 44, right: 88 }}
        />
      </div>
    </AbsoluteFill>
  );
};
