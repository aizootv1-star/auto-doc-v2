import React from 'react';
import { AbsoluteFill } from 'remotion';

const PAPER_GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E\")";

export const GlobalAtmosphere: React.FC = () => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Subtle tactile paper grain overlay */}
      <AbsoluteFill
        style={{
          backgroundImage: PAPER_GRAIN_SVG,
          opacity: 0.5,
          mixBlendMode: 'multiply',
        }}
      />

      {/* Very gentle editorial edge framing (never darkens bright paper) */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 72%, rgba(15, 23, 42, 0.14) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
