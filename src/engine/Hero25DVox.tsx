import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import rough from 'roughjs';
import { FileText } from 'lucide-react';
import type { Beat25DVox, ReactionMood, ResolvedAssets, ZoneMode } from '../types';
import {
  BrandLogoCard,
  ExpressiveReactionPop,
  MicroBeatSequencer,
  TornPaperCutout,
} from '../presets/MotionPrimitives';
import {
  EDITORIAL_FONTS,
  EDITORIAL_ZONES,
  resolveBeatZone,
} from '../theme/editorialTheme';

interface Hero25DVoxProps {
  data: Beat25DVox;
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
}

export const Hero25DVox: React.FC<Hero25DVoxProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  reactionMood = 'secret',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, '2.5d')];

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 115 },
  });

  // Deterministic roughjs yellow/red marker highlight behind key text (fixed seed = 42)
  const markerPaths = useMemo(() => {
    const gen = rough.generator();
    const rect = gen.rectangle(6, 8, 590, 50, {
      seed: 42,
      roughness: 1.8,
      fill: 'rgba(250, 204, 21, 0.52)',
      fillStyle: 'hachure',
      hachureAngle: -10,
      hachureGap: 5,
      stroke: '#DC2626',
      strokeWidth: 2.2,
    });
    return gen.toPaths(rect);
  }, []);

  // 2.6s Micro-Beat: Marker highlight swipe across the headline
  const markerProgress = interpolate(frame, [Math.round(fps * 2.2), Math.round(fps * 2.9)], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px 80px 150px',
      }}
    >
      <div
        style={{
          width: 1660,
          display: 'flex',
          alignItems: 'center',
          gap: 52,
          transform: `scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
          opacity: enter,
        }}
      >
        {/* 0.0s Micro-Beat: Left Editorial Investigation Card */}
        <div
          style={{
            flex: 1.08,
            backgroundColor: palette.cardBg,
            color: palette.ink,
            borderRadius: 16,
            padding: '46px 50px',
            border: `2px solid ${palette.cardBorder}`,
            boxShadow: palette.cardShadow,
            fontFamily: EDITORIAL_FONTS.body,
            position: 'relative',
          }}
        >
          {/* Editorial dossier header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 20,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <FileText size={24} color={palette.danger} />
              <span
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: 2.5,
                  color: palette.danger,
                  textTransform: 'uppercase',
                }}
              >
                {data.tag ?? heroTitle}
              </span>
            </div>

            {assets?.logos && assets.logos.length > 0 ? (
              <div style={{ display: 'flex', gap: 10 }}>
                {assets.logos.slice(0, 2).map((l) => (
                  <BrandLogoCard key={l.slug} logoPath={l.path} size={44} />
                ))}
              </div>
            ) : null}
          </div>

          <h1
            style={{
              fontFamily: EDITORIAL_FONTS.display,
              fontSize: 56,
              lineHeight: 1.12,
              fontWeight: 900,
              margin: '0 0 22px',
              color: palette.ink,
            }}
          >
            {data.headline}
          </h1>

          {/* 2.5s Micro-Beat: Animated roughjs yellow/red marker highlight */}
          {data.highlightText ? (
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: 22 }}>
              <svg
                width={610}
                height={68}
                viewBox="0 0 610 68"
                style={{
                  position: 'absolute',
                  left: -8,
                  top: -6,
                  pointerEvents: 'none',
                  clipPath: `inset(0 ${Math.round((1 - markerProgress) * 100)}% 0 0)`,
                }}
              >
                {markerPaths.map((p, i) => (
                  <path
                    key={i}
                    d={p.d}
                    stroke={p.stroke}
                    strokeWidth={p.strokeWidth}
                    fill={p.fill ?? 'none'}
                  />
                ))}
              </svg>
              <span
                style={{
                  position: 'relative',
                  fontFamily: EDITORIAL_FONTS.display,
                  fontSize: 32,
                  fontWeight: 900,
                  color: '#111827',
                  padding: '4px 10px',
                }}
              >
                {data.highlightText}
              </span>
            </div>
          ) : null}

          {data.subtext ? (
            <p
              style={{
                fontSize: 25,
                lineHeight: 1.48,
                color: palette.mutedInk,
                margin: 0,
                fontWeight: 600,
              }}
            >
              {data.subtext}
            </p>
          ) : null}

          <MicroBeatSequencer delaySec={1.6}>
            <div
              style={{
                marginTop: 26,
                paddingTop: 18,
                borderTop: `2px dashed ${palette.cardBorder}`,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                fontFamily: EDITORIAL_FONTS.mono,
                fontSize: 17,
                fontWeight: 700,
                color: palette.accent,
              }}
            >
              <span>INVESTIGATION BRIEF</span>
              <span>•</span>
              <span>INFRASTRUCTURE AUDIT</span>
            </div>
          </MicroBeatSequencer>
        </div>

        {/* 1.2s Micro-Beat: Right Torn-Paper Photo Cutout (12fps stop-motion) */}
        <div style={{ flex: 0.95, position: 'relative', display: 'flex', justifyContent: 'center' }}>
          {assets?.photo ? (
            <TornPaperCutout
              src={staticFile(assets.photo)}
              width={720}
              height={490}
              caption={heroTitle.toUpperCase()}
              delaySec={1.1}
              tiltDeg={-1.8}
            />
          ) : null}

          {/* 3.0s Micro-Beat: Expressive Cutout Illustration Pop */}
          <div style={{ position: 'absolute', right: -10, bottom: -36, zIndex: 5 }}>
            <ExpressiveReactionPop
              mood={reactionMood}
              reactionPath={assets?.reaction}
              delaySec={2.8}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
