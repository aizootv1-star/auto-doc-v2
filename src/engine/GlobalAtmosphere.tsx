import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';

const PAPER_GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E\")";

export const GlobalAtmosphere: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const particles = useMemo(
    () =>
      Array.from({ length: 22 }, (_, idx) => ({
        id: idx,
        x: random(`px-${idx}`) * 1920,
        y: random(`py-${idx}`) * 1080,
        size: 2 + random(`ps-${idx}`) * 4,
        speed: 0.35 + random(`pv-${idx}`) * 0.65,
        opacity: 0.14 + random(`po-${idx}`) * 0.28,
      })),
    []
  );

  const gridShift = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 48]);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Subtle drifting grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          backgroundPosition: `${gridShift}px ${gridShift * 0.5}px`,
        }}
      />

      {/* Deterministic floating dust particles */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0 }}
      >
        {particles.map((p) => {
          const yPos = (p.y - frame * p.speed + 1080) % 1080;
          const xPos = p.x + Math.sin(frame * 0.025 + p.id) * 14;
          return (
            <circle
              key={p.id}
              cx={xPos}
              cy={yPos}
              r={p.size}
              fill="#F8FAFC"
              opacity={p.opacity}
            />
          );
        })}
      </svg>

      {/* Lightweight film grain texture */}
      <AbsoluteFill
        style={{
          backgroundImage: PAPER_GRAIN_SVG,
          opacity: 0.65,
          mixBlendMode: 'overlay',
        }}
      />

      {/* Editorial vignette */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 60%, rgba(0, 0, 0, 0.58) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
