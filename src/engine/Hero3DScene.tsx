import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Globe } from 'lucide-react';
import type { Beat3DScene, ReactionMood, ResolvedAssets, ZoneMode } from '../types';
import { ExpressiveReactionPop } from '../presets/MotionPrimitives';
import {
  EDITORIAL_FONTS,
  EDITORIAL_ZONES,
  resolveBeatZone,
} from '../theme/editorialTheme';

interface Hero3DSceneProps {
  data: Beat3DScene;
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
}

export const Hero3DScene: React.FC<Hero3DSceneProps> = ({
  data,
  heroTitle,
  zone,
  assets,
  reactionMood = 'shock',
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, '3d')];

  const accent = data.accentColor ?? palette.accentSecondary;

  const rotY = interpolate(frame, [0, durationInFrames], [0, Math.PI * 1.15]);
  const rotX = interpolate(frame, [0, durationInFrames], [0.22, 0.36]);
  const camZ = interpolate(frame, [0, durationInFrames], [6.6, 5.3]);

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 90 },
  });

  const bars = data.bars ?? [
    { label: 'Q1', height: 1.4 },
    { label: 'Q2', height: 2.2 },
    { label: 'Q3', height: 3.1 },
    { label: 'Q4', height: 4.0 },
  ];

  return (
    <AbsoluteFill>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 1.6, camZ], fov: 45 }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[5, 8, 5]} intensity={1.45} color="#FFFFFF" />
        <pointLight position={[-4, -2, 4]} intensity={1.0} color={accent} />

        {data.variant === 'globe' ? (
          <group rotation={[rotX, rotY, 0]} scale={enter * 1.45}>
            <mesh>
              <icosahedronGeometry args={[1.55, 2]} />
              <meshStandardMaterial
                color="#13315C"
                roughness={0.4}
                metalness={0.55}
              />
            </mesh>
            <mesh>
              <icosahedronGeometry args={[1.58, 2]} />
              <meshBasicMaterial color={accent} wireframe />
            </mesh>
            <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
              <torusGeometry args={[2.25, 0.035, 16, 80]} />
              <meshBasicMaterial color="#F59E0B" />
            </mesh>
            <mesh rotation={[-Math.PI / 3.1, -0.4, 0.3]}>
              <torusGeometry args={[2.48, 0.025, 16, 80]} />
              <meshBasicMaterial color={accent} />
            </mesh>
          </group>
        ) : data.variant === 'towers' ? (
          <group rotation={[0.18, rotY * 0.42 - 0.5, 0]} position={[0, -1.25, 0]}>
            <mesh position={[0, -0.1, 0]}>
              <boxGeometry args={[7.4, 0.18, 3.4]} />
              <meshStandardMaterial color="#13315C" metalness={0.45} roughness={0.35} />
            </mesh>
            {bars.map((bar, i) => {
              const barGrow = spring({
                frame: Math.max(0, frame - i * 8),
                fps,
                config: { damping: 14, stiffness: 100 },
              });
              const h = Math.max(0.25, bar.height * barGrow);
              const x = (i - (bars.length - 1) / 2) * 1.45;
              return (
                <mesh key={bar.label} position={[x, h / 2, 0]}>
                  <boxGeometry args={[0.88, h, 0.88]} />
                  <meshStandardMaterial
                    color={i === bars.length - 1 ? '#F59E0B' : accent}
                    metalness={0.32}
                    roughness={0.28}
                  />
                </mesh>
              );
            })}
          </group>
        ) : (
          <group rotation={[rotX, rotY * 0.7, 0]} scale={enter}>
            {[-1.5, 0, 1.5].map((x, i) => (
              <mesh
                key={i}
                position={[
                  x,
                  Math.sin(frame * 0.06 + i * 1.2) * 0.35,
                  (i - 1) * 0.6,
                ]}
                rotation={[0.4, 0.6 + i * 0.3, 0]}
              >
                <boxGeometry args={[1.05, 1.05, 1.05]} />
                <meshStandardMaterial
                  color={i === 1 ? '#F59E0B' : accent}
                  metalness={0.4}
                  roughness={0.25}
                />
              </mesh>
            ))}
          </group>
        )}
      </ThreeCanvas>

      {/* Crisp Top-Left HUD */}
      <div
        style={{
          position: 'absolute',
          top: 72,
          left: 96,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          fontFamily: EDITORIAL_FONTS.body,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Globe size={26} color={accent} />
          <span
            style={{
              fontFamily: EDITORIAL_FONTS.mono,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: 'uppercase',
              color: accent,
            }}
          >
            {heroTitle}
          </span>
        </div>
        <div
          style={{
            fontFamily: EDITORIAL_FONTS.display,
            fontSize: 48,
            fontWeight: 900,
            color: palette.ink,
            maxWidth: 920,
            textShadow: palette.isDark ? '0 4px 24px rgba(0,0,0,0.65)' : 'none',
          }}
        >
          {data.title}
        </div>
      </div>

      {/* Tower Legend Pills */}
      {data.variant === 'towers' ? (
        <div
          style={{
            position: 'absolute',
            left: 96,
            bottom: 165,
            display: 'flex',
            gap: 14,
          }}
        >
          {bars.map((b, i) => (
            <div
              key={b.label}
              style={{
                padding: '10px 18px',
                borderRadius: 12,
                backgroundColor: palette.cardBg,
                border: `2px solid ${i === bars.length - 1 ? '#F59E0B' : palette.cardBorder}`,
                color: palette.ink,
                fontFamily: EDITORIAL_FONTS.mono,
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              {b.label}
            </div>
          ))}
        </div>
      ) : null}

      <ExpressiveReactionPop
        mood={reactionMood}
        reactionPath={assets?.reaction}
        delaySec={2.2}
        style={{ position: 'absolute', top: 68, right: 92 }}
      />
    </AbsoluteFill>
  );
};
