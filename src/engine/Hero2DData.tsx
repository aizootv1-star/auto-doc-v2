import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { TrendingUp } from 'lucide-react';
import type { Beat2DData } from '../types';

interface Hero2DDataProps {
  data: Beat2DData;
  heroTitle: string;
}

export const Hero2DData: React.FC<Hero2DDataProps> = ({ data, heroTitle }) => {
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
    <AbsoluteFill
      style={{
        backgroundColor: '#0A0D14',
        backgroundImage:
          'radial-gradient(circle at 50% 35%, rgba(245, 158, 11, 0.12), transparent 60%), linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 48px 48px, 48px 48px',
        color: '#F8FAFC',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        padding: '90px 120px 170px',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          opacity: titleOpacity,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          marginBottom: 24,
        }}
      >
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
            gap: 28,
            marginTop: 12,
          }}
        >
          <div style={{ fontSize: 42, fontWeight: 700, marginBottom: 8 }}>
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
    </AbsoluteFill>
  );
};
