import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Circle, Triangle } from '@remotion/shapes';
import { TrendingUp } from 'lucide-react';
import type { Beat2DData, ReactionMood, ResolvedAssets } from '../types';
import {
  CameraRig25D,
  ExpressiveReactionPop,
} from '../presets/MotionPrimitives';

interface Hero2DDataProps {
  data: Beat2DData;
  heroTitle: string;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
}

export const Hero2DData: React.FC<Hero2DDataProps> = ({
  data,
  heroTitle,
  assets,
  reactionMood,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const titleOpacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateRight: 'clamp',
  });

  const animatedCounter = Math.round(
    interpolate(enter, [0, 1], [0, data.value], {
      extrapolateRight: 'clamp',
    })
  );

  const items = data.items ?? [
    { label: data.label, value: data.value, color: '#F59E0B' },
  ];
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0A0D14' }}>
      <CameraRig25D zoomPunch={1.06} tiltDeg={1.2} whipPan={false}>
        <AbsoluteFill
          style={{
            color: '#F8FAFC',
            fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
            padding: '84px 120px 170px',
            justifyContent: 'center',
          }}
        >
      {/* Decorative @remotion/shapes geometric accents */}
      <div
        style={{
          position: 'absolute',
          right: 110,
          top: 90,
          opacity: 0.14,
          transform: `rotate(${interpolate(frame, [0, 300], [0, 45])}deg)`,
        }}
      >
        <Circle radius={120} fill="none" stroke="#F59E0B" strokeWidth={3} />
      </div>
      <div
        style={{
          position: 'absolute',
          right: 170,
          top: 150,
          opacity: 0.12,
        }}
      >
        <Triangle length={110} direction="up" fill="#38BDF8" />
      </div>

      {/* Top Header + Reaction Badge */}
      <div
        style={{
          opacity: titleOpacity,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <TrendingUp size={28} color="#F59E0B" />
          <span
            style={{
              fontSize: 22,
              letterSpacing: 3,
              textTransform: 'uppercase',
              color: '#F59E0B',
              fontWeight: 700,
            }}
          >
            {heroTitle}
          </span>
        </div>

        {reactionMood ? (
          <ExpressiveReactionPop mood={reactionMood} delaySec={1.6} />
        ) : null}
      </div>

      {data.variant === 'counter' ? (
        <div
          style={{
            transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px)`,
            opacity: enter,
          }}
        >
          <div
            style={{
              fontSize: 150,
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: -4,
              color: '#FFFFFF',
            }}
          >
            {animatedCounter.toLocaleString('en-IN')}
            {data.unit ? (
              <span style={{ color: '#F59E0B', fontSize: 96, marginLeft: 16 }}>
                {data.unit}
              </span>
            ) : null}
          </div>
          <div
            style={{
              marginTop: 28,
              fontSize: 38,
              color: '#94A3B8',
              fontWeight: 500,
            }}
          >
            {data.label}
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 26,
            marginTop: 8,
          }}
        >
          <div style={{ fontSize: 42, fontWeight: 700, marginBottom: 6 }}>
            {data.label}
          </div>
          {items.map((item, idx) => {
            const barSpring = spring({
              frame: Math.max(0, frame - idx * 6),
              fps,
              config: { damping: 18, stiffness: 110 },
            });
            const pct = (item.value / maxVal) * 100 * barSpring;
            const displayVal = Math.round(item.value * barSpring);

            return (
              <div key={item.label} style={{ width: '100%' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 26,
                    fontWeight: 600,
                    marginBottom: 10,
                    color: '#E2E8F0',
                  }}
                >
                  <span>{item.label}</span>
                  <span style={{ color: item.color ?? '#F59E0B' }}>
                    {displayVal.toLocaleString('en-IN')}
                    {data.unit ? ` ${data.unit}` : ''}
                  </span>
                </div>
                <div
                  style={{
                    height: 36,
                    width: '100%',
                    backgroundColor: 'rgba(255,255,255,0.07)',
                    borderRadius: 10,
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${pct}%`,
                      background: item.color ?? '#F59E0B',
                      borderRadius: 10,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Optional Entity Logos Strip */}
      {assets?.logos && assets.logos.length > 0 ? (
        <div
          style={{
            display: 'flex',
            gap: 24,
            marginTop: 32,
            opacity: enter,
          }}
        >
          {assets.logos.map((l) => (
            <div
              key={l.slug}
              style={{
                backgroundColor: '#111827',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: 12,
                padding: '10px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Img
                src={staticFile(l.path)}
                style={{ width: 32, height: 32, objectFit: 'contain' }}
              />
              <span style={{ fontSize: 18, fontWeight: 700, color: '#CBD5E1' }}>
                {l.slug.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      ) : null}
        </AbsoluteFill>
      </CameraRig25D>
    </AbsoluteFill>
  );
};
