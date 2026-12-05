import React, { useMemo } from 'react';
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
import rough from 'roughjs';
import { FileText } from 'lucide-react';
import type { Beat25DVox, ReactionMood, ResolvedAssets } from '../types';
import {
  CameraRig25D,
  ExpressiveReactionPop,
  MicroBeatSequencer,
} from '../presets/MotionPrimitives';

interface Hero25DVoxProps {
  data: Beat25DVox;
  heroTitle: string;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
}

export const Hero25DVox: React.FC<Hero25DVoxProps> = ({
  data,
  heroTitle,
  assets,
  reactionMood = 'secret',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 115 },
  });

  const blurPx = interpolate(frame, [0, 14], [8, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });

  // Deterministic roughjs marker behind text (fixed seed = 42)
  const markerPaths = useMemo(() => {
    const gen = rough.generator();
    const rect = gen.rectangle(6, 10, 560, 46, {
      seed: 42,
      roughness: 1.7,
      fill: 'rgba(250, 204, 21, 0.45)',
      fillStyle: 'hachure',
      hachureAngle: -10,
      hachureGap: 5,
      stroke: '#CA8A04',
      strokeWidth: 2,
    });
    return gen.toPaths(rect);
  }, []);

  const markerProgress = interpolate(frame, [18, 44], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const kenBurnsScale = interpolate(frame, [0, durationInFrames], [1.0, 1.12], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#121316',
        backgroundImage:
          'radial-gradient(rgba(255,255,255,0.08) 1.5px, transparent 1.5px)',
        backgroundSize: '20px 20px',
      }}
    >
      <CameraRig25D zoomPunch={1.12} tiltDeg={2.4}>
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            filter: `blur(${blurPx}px)`,
          }}
        >
          <div
            style={{
              width: 1560,
              display: 'flex',
              alignItems: 'center',
              gap: 44,
              transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
              opacity: enter,
            }}
          >
            {/* Sub-Beat 0s: Editorial Paper Card */}
            <div
              style={{
                flex: 1.25,
                padding: '60px 68px',
                backgroundColor: '#F3EFE6',
                color: '#18181B',
                borderRadius: 6,
                boxShadow: '0 36px 80px rgba(0, 0, 0, 0.72)',
                fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
                position: 'relative',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 22,
                  fontFamily: 'system-ui, sans-serif',
                }}
              >
                <FileText size={22} color="#B91C1C" />
                <span
                  style={{
                    fontSize: 17,
                    fontWeight: 800,
                    letterSpacing: 2.5,
                    textTransform: 'uppercase',
                    color: '#B91C1C',
                  }}
                >
                  {data.tag ?? heroTitle}
                </span>
              </div>

              <div
                style={{
                  fontSize: 54,
                  fontWeight: 900,
                  lineHeight: 1.15,
                  letterSpacing: -1.2,
                  color: '#09090B',
                }}
              >
                {data.headline}
              </div>

              {data.highlightText ? (
                <div
                  style={{
                    position: 'relative',
                    display: 'inline-block',
                    marginTop: 28,
                    padding: '10px 20px',
                  }}
                >
                  <svg
                    width={580}
                    height={66}
                    viewBox="0 0 580 66"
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
                      fontSize: 32,
                      fontWeight: 800,
                      color: '#18181B',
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
                    marginTop: 24,
                    fontSize: 25,
                    lineHeight: 1.45,
                    color: '#3F3F46',
                    fontFamily: 'system-ui, sans-serif',
                    borderTop: '2px solid #D4D4D8',
                    paddingTop: 18,
                  }}
                >
                  {data.subtext}
                </div>
              ) : null}
            </div>

            {/* Sub-Beat 1.5s: Vox White-Border Photo Cutout + Ken Burns + Expressive Reaction */}
            {assets?.photo ? (
              <div style={{ flex: 0.9, position: 'relative' }}>
                <MicroBeatSequencer delaySec={1.2}>
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      padding: 14,
                      boxShadow: '0 28px 65px rgba(0, 0, 0, 0.78)',
                      clipPath:
                        'polygon(0% 1%, 99% 0%, 100% 98%, 97% 100%, 2% 99%, 0% 97%)',
                    }}
                  >
                    <div style={{ position: 'relative', overflow: 'hidden' }}>
                      <Img
                        src={staticFile(assets.photo)}
                        style={{
                          width: '100%',
                          height: 440,
                          objectFit: 'cover',
                          transform: `scale(${kenBurnsScale})`,
                          filter: 'contrast(1.12) saturate(0.85)',
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          backgroundImage:
                            'radial-gradient(rgba(0,0,0,0.22) 1px, transparent 1px)',
                          backgroundSize: '6px 6px',
                        }}
                      />
                    </div>
                  </div>
                </MicroBeatSequencer>

                <ExpressiveReactionPop
                  mood={reactionMood}
                  delaySec={2.8}
                  style={{ position: 'absolute', right: -20, bottom: -26 }}
                />
              </div>
            ) : null}
          </div>
        </AbsoluteFill>
      </CameraRig25D>
    </AbsoluteFill>
  );
};
