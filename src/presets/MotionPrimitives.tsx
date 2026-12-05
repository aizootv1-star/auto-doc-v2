import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { ReactionMood } from '../types';

/**
 * 1. CameraRig25D: Keyframed zoom-punch (1.0 -> 1.18), whip-pan transitions,
 * subtle handheld drift, and 3D perspective tilt. ZERO static frames.
 */
export const CameraRig25D: React.FC<{
  children: React.ReactNode;
  zoomPunch?: number;
  tiltDeg?: number;
  whipPan?: boolean;
}> = ({ children, zoomPunch = 1.16, tiltDeg = 2.6, whipPan = true }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const ease = Easing.inOut(Easing.cubic);
  const mid = Math.floor(durationInFrames * 0.45);
  const punchFrame = Math.floor(durationInFrames * 0.65);
  const end = Math.max(4, durationInFrames - 1);

  const scale = interpolate(
    frame,
    [0, 18, mid, punchFrame, end],
    [1.14, 1.0, 1.05, zoomPunch, 1.08],
    { easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const whipX = whipPan
    ? interpolate(frame, [0, 14, Math.max(15, end - 10), end], [90, 0, 0, -60], {
        easing: ease,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  // Subtle handheld camera drift
  const driftX = Math.sin(frame * 0.045) * 8;
  const driftY = Math.cos(frame * 0.038) * 6;
  const rotY = interpolate(frame, [0, end], [-tiltDeg, tiltDeg], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rotX = interpolate(frame, [0, end], [tiltDeg * 0.6, -tiltDeg * 0.5], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ perspective: 1400, overflow: 'hidden' }}>
      <div
        style={{
          width: '100%',
          height: '100%',
          transform: `translate3d(${whipX + driftX}px, ${driftY}px, 0) scale(${scale}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          transformOrigin: '50% 50%',
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

/**
 * 2. MicroBeatSequencer: Triggers sub-beat stages every 2.0–2.5s
 * (0s: Hero stat/headline -> 2s: Cutout/Logo reveal -> 4s: Highlight/Reaction zoom).
 */
export function useMicroBeat(intervalSec = 2.2) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const intervalFrames = Math.max(30, Math.round(intervalSec * fps));
  const stage = Math.floor(frame / intervalFrames);
  const localFrame = frame % intervalFrames;
  const stageProgress = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 150 },
  });

  return {
    stage,
    localFrame,
    stageProgress,
    isCutoutPhase: frame >= Math.round(fps * 1.6),
    isReactionPhase: frame >= Math.round(fps * 3.2),
  };
}

export const MicroBeatSequencer: React.FC<{
  delaySec: number;
  children: React.ReactNode;
}> = ({ delaySec, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startFrame = Math.round(delaySec * fps);

  if (frame < startFrame) {
    return null;
  }

  const pop = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 13, stiffness: 165 },
  });

  return (
    <div
      style={{
        opacity: pop,
        transform: `translateY(${interpolate(pop, [0, 1], [28, 0])}px) scale(${interpolate(
          pop,
          [0, 1],
          [0.88, 1]
        )})`,
      }}
    >
      {children}
    </div>
  );
};

/**
 * 3. ExpressiveReactionPop: Bold editorial cutout reaction visual (not a tiny badge!)
 * with high-bounce spring entrance and idle breathing.
 */
const REACTION_VISUALS: Record<
  ReactionMood,
  { bg: string; ring: string; label: string; glyph: string }
> = {
  shock: { bg: '#DC2626', ring: '#FEF08A', label: 'MASSIVE SHOCK', glyph: '!' },
  secret: { bg: '#1E293B', ring: '#F59E0B', label: 'HIDDEN TRUTH', glyph: '◎' },
  boom: { bg: '#D97706', ring: '#FFFFFF', label: 'SURGE MODE', glyph: '▲' },
  tech: { bg: '#0284C7', ring: '#BAE6FD', label: 'CORE ENGINE', glyph: '⚡' },
  warning: { bg: '#991B1B', ring: '#FCA5A5', label: 'RED FLAG', glyph: '⚠' },
};

export const ExpressiveReactionPop: React.FC<{
  mood: ReactionMood;
  delaySec?: number;
  style?: React.CSSProperties;
}> = ({ mood, delaySec = 2.0, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const trigger = Math.round(delaySec * fps);
  if (frame < trigger) return null;

  const bounce = spring({
    frame: frame - trigger,
    fps,
    config: { damping: 9, stiffness: 190, mass: 0.85 },
  });
  const breathe = 1 + Math.sin((frame - trigger) * 0.08) * 0.025;
  const spec = REACTION_VISUALS[mood] ?? REACTION_VISUALS.tech;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '16px 26px',
        backgroundColor: spec.bg,
        border: '5px solid #FFFFFF',
        borderRadius: 20,
        boxShadow: '0 22px 48px rgba(0, 0, 0, 0.72)',
        transform: `scale(${bounce * breathe}) rotate(${interpolate(bounce, [0, 1], [-12, -3])}deg)`,
        opacity: Math.min(1, bounce * 1.4),
        fontFamily: 'system-ui, -apple-system, sans-serif',
        ...style,
      }}
    >
      <div
        style={{
          width: 62,
          height: 62,
          borderRadius: '50%',
          backgroundColor: spec.ring,
          color: spec.bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 34,
          fontWeight: 900,
        }}
      >
        {spec.glyph}
      </div>
      <div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 800,
            letterSpacing: 2,
            color: spec.ring,
          }}
        >
          KEY MOMENT
        </div>
        <div style={{ fontSize: 24, fontWeight: 900, color: '#FFFFFF' }}>
          {spec.label}
        </div>
      </div>
    </div>
  );
};

/**
 * 4. LiveNetworkPulses: Fast-moving glowing data packets along SVG connection lines.
 */
export const LiveNetworkPulses: React.FC<{
  lines: { x1: number; y1: number; x2: number; y2: number; color: string }[];
  progress: number;
}> = ({ lines, progress }) => {
  const frame = useCurrentFrame();

  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {lines.map((l, idx) => {
        const dx = l.x2 - l.x1;
        const dy = l.y2 - l.y1;
        const len = Math.hypot(dx, dy);
        const dashOffset = len * (1 - progress);

        return (
          <g key={idx}>
            <line
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={l.color}
              strokeOpacity={0.25}
              strokeWidth={8}
            />
            <line
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={l.color}
              strokeWidth={3.5}
              strokeDasharray={len}
              strokeDashoffset={dashOffset}
            />
            {progress > 0.45
              ? [0, 0.33, 0.66].map((offset) => {
                  const t = (frame * 0.036 + idx * 0.21 + offset) % 1;
                  const px = l.x1 + dx * t;
                  const py = l.y1 + dy * t;
                  return (
                    <g key={offset}>
                      <circle cx={px} cy={py} r={12} fill={l.color} opacity={0.35} />
                      <circle
                        cx={px}
                        cy={py}
                        r={6}
                        fill="#FFFFFF"
                        stroke={l.color}
                        strokeWidth={2.5}
                      />
                    </g>
                  );
                })
              : null}
          </g>
        );
      })}
    </svg>
  );
};

/**
 * 5a. SplitCompare: Two-side editorial comparison panel.
 */
export const SplitCompare: React.FC<{
  leftTitle: string;
  leftValue: string;
  rightTitle: string;
  rightValue: string;
}> = ({ leftTitle, leftValue, rightTitle, rightValue }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const leftSpring = spring({ frame, fps, config: { damping: 15, stiffness: 120 } });
  const rightSpring = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 15, stiffness: 120 },
  });

  return (
    <div style={{ display: 'flex', gap: 36, width: '100%' }}>
      <div
        style={{
          flex: 1,
          padding: 40,
          borderRadius: 18,
          backgroundColor: '#1E293B',
          border: '2px solid #64748B',
          transform: `translateX(${interpolate(leftSpring, [0, 1], [-50, 0])}px)`,
          opacity: leftSpring,
        }}
      >
        <div style={{ fontSize: 24, color: '#94A3B8', fontWeight: 700 }}>{leftTitle}</div>
        <div style={{ fontSize: 72, color: '#F8FAFC', fontWeight: 900, marginTop: 12 }}>
          {leftValue}
        </div>
      </div>
      <div
        style={{
          flex: 1,
          padding: 40,
          borderRadius: 18,
          backgroundColor: '#1E1B18',
          border: '3px solid #F59E0B',
          transform: `translateX(${interpolate(rightSpring, [0, 1], [50, 0])}px)`,
          opacity: rightSpring,
        }}
      >
        <div style={{ fontSize: 24, color: '#F59E0B', fontWeight: 700 }}>{rightTitle}</div>
        <div style={{ fontSize: 72, color: '#FFFFFF', fontWeight: 900, marginTop: 12 }}>
          {rightValue}
        </div>
      </div>
    </div>
  );
};

/**
 * 5b. MapFlyover: Geographic route zoom-in with animated arc.
 */
export const MapFlyover: React.FC<{
  fromLabel: string;
  toLabel: string;
}> = ({ fromLabel, toLabel }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(frame, [0, Math.max(30, durationInFrames * 0.7)], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <svg width={960} height={340} viewBox="0 0 960 340">
      <path
        d="M 140 240 Q 480 40 820 220"
        fill="none"
        stroke="#38BDF8"
        strokeWidth={4}
        strokeDasharray="10 8"
      />
      <circle cx={140} cy={240} r={12} fill="#F59E0B" />
      <text x={140} y={285} textAnchor="middle" fill="#F8FAFC" fontSize={22} fontWeight={800}>
        {fromLabel}
      </text>
      <circle cx={820} cy={220} r={12} fill="#10B981" />
      <text x={820} y={265} textAnchor="middle" fill="#F8FAFC" fontSize={22} fontWeight={800}>
        {toLabel}
      </text>
      <circle
        cx={interpolate(t, [0, 1], [140, 820])}
        cy={interpolate(t, [0, 0.5, 1], [240, 115, 220])}
        r={10}
        fill="#FFFFFF"
      />
    </svg>
  );
};
