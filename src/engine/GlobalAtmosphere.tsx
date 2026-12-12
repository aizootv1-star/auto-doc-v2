import React from 'react';
import { AbsoluteFill } from 'remotion';

export const GlobalAtmosphere: React.FC = () => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Zero-CPU SWANGLE-safe micro-texture (replaces heavy per-frame feTurbulence SVG) */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'radial-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 0)',
          backgroundSize: '4px 4px',
        }}
      />

      {/* Crisp peripheral cinema vignette preserving center brightness */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 66%, rgba(3, 7, 18, 0.36) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
