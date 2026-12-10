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
import type { ReactionMood } from '../types';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';

/**
 * 0. useStep12fps: Quantizes 60fps frame to 12fps (step = 5 frames)
 * for authentic Vox tactile paper cutout & stop-motion feel.
 */
export function useStep12fps(step = 5): number {
  const frame = useCurrentFrame();
  return Math.floor(frame / step) * step;
}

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
 * 3. ExpressiveReactionPop: Large, expressive editorial cutout illustration / visual stamp
 * (ZERO "KEY MOMENT" text stickers!) with 12fps stop-motion bounce spring.
 */
const REACTION_VISUALS: Record<
  ReactionMood,
  { bg: string; ring: string; ink: string; caption: string; glyph: string }
> = {
  shock: { bg: '#FEF2F2', ring: '#DC2626', ink: '#991B1B', caption: '4X SURGE', glyph: '!' },
  secret: { bg: '#FFFBEB', ring: '#D97706', ink: '#111827', caption: 'DEEP AUDIT', glyph: 'I' },
  boom: { bg: '#ECFDF5', ring: '#059669', ink: '#065F46', caption: 'HYPER SCALE', glyph: '+' },
  tech: { bg: '#EFF6FF', ring: '#0284C7', ink: '#0C4A6E', caption: 'LIVE ROUTING', glyph: '*' },
  warning: { bg: '#FEF2F2', ring: '#B91C1C', ink: '#7F1D1D', caption: 'BOTTLENECK', glyph: '!' },
};

export const ExpressiveReactionPop: React.FC<{
  mood: ReactionMood;
  reactionPath?: string;
  delaySec?: number;
  style?: React.CSSProperties;
}> = ({ mood, reactionPath, delaySec = 2.5, style }) => {
  const frame = useCurrentFrame();
  const stepFrame = useStep12fps(5);
  const { fps } = useVideoConfig();
  const trigger = Math.round(delaySec * fps);
  if (frame < trigger) return null;

  const bounce = spring({
    frame: Math.max(0, stepFrame - trigger),
    fps,
    config: { damping: 9, stiffness: 195, mass: 0.85 },
  });
  const breathe = 1 + Math.sin(Math.max(0, stepFrame - trigger) * 0.09) * 0.028;
  const spec = REACTION_VISUALS[mood] ?? REACTION_VISUALS.tech;

  if (reactionPath) {
    return (
      <div
        style={{
          transform: `scale(${bounce * breathe}) rotate(${interpolate(bounce, [0, 1], [-10, -2])}deg)`,
          opacity: Math.min(1, bounce * 1.4),
          filter: 'drop-shadow(0 20px 36px rgba(15, 23, 42, 0.28))',
          ...style,
        }}
      >
        <Img
          src={staticFile(reactionPath)}
          style={{
            width: 240,
            height: 170,
            objectFit: 'contain',
          }}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '16px 26px',
        backgroundColor: spec.bg,
        border: `4px solid ${spec.ring}`,
        borderRadius: 20,
        boxShadow: '0 20px 44px rgba(15, 23, 42, 0.24)',
        transform: `scale(${bounce * breathe}) rotate(${interpolate(bounce, [0, 1], [-10, -2])}deg)`,
        opacity: Math.min(1, bounce * 1.4),
        fontFamily: EDITORIAL_FONTS.display,
        ...style,
      }}
    >
      <div
        style={{
          width: 58,
          height: 58,
          borderRadius: '50%',
          backgroundColor: spec.ring,
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 32,
          fontWeight: 900,
        }}
      >
        {spec.glyph}
      </div>
      <div style={{ fontSize: 24, fontWeight: 900, color: spec.ink, letterSpacing: 0.5 }}>
        {spec.caption}
      </div>
    </div>
  );
};

/**
 * 3b. TornPaperCutout: Crisp white torn-paper frame + multi-layer parallax shadow
 * + 12fps stop-motion tactile micro-jitter for Vox documentary photos.
 */
export const TornPaperCutout: React.FC<{
  src: string;
  width?: number;
  height?: number;
  caption?: string;
  delaySec?: number;
  tiltDeg?: number;
}> = ({ src, width = 760, height = 500, caption, delaySec = 1.2, tiltDeg = -1.6 }) => {
  const frame = useCurrentFrame();
  const stepFrame = useStep12fps(5);
  const { fps, durationInFrames } = useVideoConfig();
  const trigger = Math.round(delaySec * fps);

  const pop = spring({
    frame: Math.max(0, frame - trigger),
    fps,
    config: { damping: 14, stiffness: 135 },
  });

  const kenBurns = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Subtle 12fps paper cutout wobble
  const stepTilt = tiltDeg + Math.sin(stepFrame * 0.14) * 0.45;
  const stepY = Math.cos(stepFrame * 0.11) * 2.5;

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        opacity: frame < trigger ? 0 : Math.min(1, pop * 1.4),
        transform: `translateY(${interpolate(pop, [0, 1], [44, 0]) + stepY}px) scale(${interpolate(
          pop,
          [0, 1],
          [0.9, 1]
        )}) rotate(${stepTilt}deg)`,
      }}
    >
      {/* Multi-layer parallax paper shadow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'translate(14px, 16px) rotate(1.5deg)',
          backgroundColor: 'rgba(17, 24, 39, 0.16)',
          borderRadius: 6,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'translate(-8px, 10px) rotate(-1deg)',
          backgroundColor: '#EAE4D3',
          border: '2px solid #D6CEB8',
          borderRadius: 6,
        }}
      />

      {/* Crisp white torn-paper border frame */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          backgroundColor: '#FFFFFF',
          padding: 18,
          borderRadius: 4,
          border: '3px solid #FFFFFF',
          boxShadow: '0 22px 48px rgba(15, 23, 42, 0.22)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            overflow: 'hidden',
            borderRadius: 2,
            backgroundColor: '#E2E8F0',
          }}
        >
          <Img
            src={src}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${kenBurns})`,
            }}
          />
        </div>

        {/* Editorial masking tape strips */}
        <div
          style={{
            position: 'absolute',
            top: -6,
            left: 36,
            width: 110,
            height: 28,
            backgroundColor: 'rgba(253, 224, 71, 0.72)',
            transform: 'rotate(-8deg)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: -4,
            right: 40,
            width: 100,
            height: 26,
            backgroundColor: 'rgba(253, 224, 71, 0.72)',
            transform: 'rotate(7deg)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
          }}
        />

        {caption ? (
          <div
            style={{
              position: 'absolute',
              left: 28,
              bottom: 28,
              backgroundColor: 'rgba(17, 24, 39, 0.90)',
              color: '#F8FAFC',
              padding: '8px 16px',
              borderRadius: 8,
              fontSize: 16,
              fontWeight: 700,
              fontFamily: EDITORIAL_FONTS.mono,
              letterSpacing: 0.6,
            }}
          >
            {caption}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/**
 * 3c. BrandLogoCard: Tactile white/slate card ensuring brand-colored SVGs
 * remain 100% crisp and visible on bright cream paper & blue atlas zones.
 */
export const BrandLogoCard: React.FC<{
  logoPath: string;
  label?: string;
  size?: number;
}> = ({ logoPath, label, size = 56 }) => {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 16px',
        borderRadius: 14,
        backgroundColor: '#FFFFFF',
        border: '2px solid #CBD5E1',
        boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
      }}
    >
      <Img
        src={staticFile(logoPath)}
        style={{
          width: size,
          height: Math.round(size * 0.62),
          objectFit: 'contain',
        }}
      />
      {label ? (
        <span
          style={{
            fontFamily: EDITORIAL_FONTS.display,
            fontSize: 18,
            fontWeight: 800,
            color: '#0F172A',
          }}
        >
          {label}
        </span>
      ) : null}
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
