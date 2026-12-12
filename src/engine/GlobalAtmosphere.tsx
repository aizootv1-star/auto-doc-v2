import React from 'react';
import { AbsoluteFill } from 'remotion';

export const GlobalAtmosphere: React.FC<{ pramanLight?: boolean }> = ({ pramanLight = false }) => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Zero-CPU SWANGLE-safe micro-texture (replaces heavy per-frame feTurbulence SVG) */}
      <AbsoluteFill
        style={{
          backgroundImage: pramanLight
            ? 'radial-gradient(rgba(20, 17, 14, 0.03) 0.8px, transparent 0)'
            : 'radial-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 0)',
          backgroundSize: '4px 4px',
        }}
      />

      {/* Crisp peripheral vignette preserving paper/scene brightness */}
      <AbsoluteFill
        style={{
          background: pramanLight
            ? 'radial-gradient(circle at 50% 50%, transparent 68%, rgba(20, 17, 14, 0.09) 100%)'
            : 'radial-gradient(circle at 50% 50%, transparent 66%, rgba(3, 7, 18, 0.36) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
