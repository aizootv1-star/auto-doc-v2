import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import rough from 'roughjs';
import { FileText } from 'lucide-react';
import type { Beat25DVox } from '../types';

interface Hero25DVoxProps {
  data: Beat25DVox;
  heroTitle: string;
}

export const Hero25DVox: React.FC<Hero25DVoxProps> = ({ data, heroTitle }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  // Continuous 2.5D parallax camera rig
  const camRotateY = interpolate(frame, [0, durationInFrames], [-3.5, 3.5]);
  const camRotateX = interpolate(frame, [0, durationInFrames], [2.2, -1.5]);
  const camScale = interpolate(frame, [0, durationInFrames], [1.0, 1.07]);
  const blurPx = interpolate(frame, [0, 16], [10, 0], {
    extrapolateRight: 'clamp',
  });

  // Deterministic roughjs marker highlight (fixed seed = 42, zero jitter)
  const markerPaths = useMemo(() => {
    const gen = rough.generator();
    const rect = gen.rectangle(8, 12, 520, 44, {
      seed: 42,
      roughness: 1.8,
      fill: 'rgba(239, 68, 68, 0.28)',
      fillStyle: 'hachure',
      hachureAngle: -12,
      hachureGap: 6,
      stroke: '#EF4444',
      strokeWidth: 2.5,
    });
    return gen.toPaths(rect);
  }, []);

  const markerProgress = interpolate(frame, [14, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#121316',
        backgroundImage:
          'radial-gradient(rgba(255,255,255,0.07) 1.5px, transparent 1.5px)',
        backgroundSize: '22px 22px',
        justifyContent: 'center',
        alignItems: 'center',
        perspective: 1200,
        overflow: 'hidden',
      }}
    >
      {/* 2.5D Parallax Paper Card */}
      <div
        style={{
          width: 1320,
          padding: '72px 84px',
          backgroundColor: '#F3EFE6',
          color: '#18181B',
          borderRadius: 6,
          boxShadow:
            '0 40px 90px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255,255,255,0.08)',
          transform: `scale(${camScale * interpolate(enter, [0, 1], [0.92, 1])}) rotateX(${camRotateX}deg) rotateY(${camRotateY}deg)`,
          filter: `blur(${blurPx}px)`,
          fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
          position: 'relative',
        }}
      >
        {/* Editorial Tag */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 26,
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <FileText size={22} color="#B91C1C" />
          <span
            style={{
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: 2.5,
              textTransform: 'uppercase',
              color: '#B91C1C',
            }}
          >
            {data.tag ?? heroTitle}
          </span>
        </div>

        {/* Newspaper Headline */}
        <div
          style={{
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.14,
            letterSpacing: -1.5,
            color: '#09090B',
          }}
        >
          {data.headline}
        </div>

        {/* Highlighted Evidence Strip with roughjs marker */}
        {data.highlightText ? (
          <div
            style={{
              position: 'relative',
              display: 'inline-block',
              marginTop: 34,
              padding: '12px 22px',
            }}
          >
            <svg
              width={540}
              height={68}
              viewBox="0 0 540 68"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: '100%',
                height: '100%',
                clipPath: `inset(0 ${(1 - markerProgress) * 100}% 0 0)`,
              }}
            >
              {markerPaths.map((p, idx) => (
                <path
                  key={idx}
                  d={p.d}
                  stroke={p.stroke}
                  strokeWidth={p.strokeWidth}
                  fill={p.fill}
                />
              ))}
            </svg>
            <span
              style={{
                position: 'relative',
                fontSize: 34,
                fontWeight: 800,
                color: '#7F1D1D',
                fontFamily: 'system-ui, sans-serif',
              }}
            >
              {data.highlightText}
            </span>
          </div>
        ) : null}

        {data.subtext ? (
          <div
            style={{
              marginTop: 28,
              fontSize: 28,
              lineHeight: 1.45,
              color: '#3F3F46',
              fontFamily: 'system-ui, sans-serif',
              borderTop: '2px solid #D4D4D8',
              paddingTop: 22,
            }}
          >
            {data.subtext}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
