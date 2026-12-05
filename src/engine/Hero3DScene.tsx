import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Globe } from 'lucide-react';
import type { Beat3DScene, ResolvedAssets } from '../types';

interface Hero3DSceneProps {
  data: Beat3DScene;
  heroTitle: string;
  assets?: ResolvedAssets;
}

export const Hero3DScene: React.FC<Hero3DSceneProps> = ({
  data,
  heroTitle,
  assets,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const accent = data.accentColor ?? '#38BDF8';

  const rotY = interpolate(frame, [0, durationInFrames], [0, Math.PI * 1.25]);
  const rotX = interpolate(frame, [0, durationInFrames], [0.22, 0.38]);
  const camZ = interpolate(frame, [0, durationInFrames], [6.8, 5.4]);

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
    <AbsoluteFill
      style={{
        backgroundColor: '#060911',
        backgroundImage:
          'radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.14), transparent 65%)',
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 1.6, camZ], fov: 45 }}
      >
        <ambientLight intensity={0.65} />
        <directionalLight position={[5, 8, 5]} intensity={1.4} color="#FFFFFF" />
        <pointLight position={[-4, -2, 4]} intensity={0.95} color={accent} />

        {data.variant === 'globe' ? (
          <group rotation={[rotX, rotY, 0]} scale={enter * 1.45}>
            <mesh>
              <icosahedronGeometry args={[1.55, 2]} />
              <meshStandardMaterial
                color="#0F172A"
                roughness={0.45}
                metalness={0.65}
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
          <group rotation={[0.18, rotY * 0.45 - 0.5, 0]} position={[0, -1.25, 0]}>
            {/* Base Grid Platform */}
            <mesh position={[0, -0.1, 0]}>
              <boxGeometry args={[7.2, 0.16, 3.2]} />
              <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.4} />
            </mesh>
            {bars.map((bar, i) => {
              const h = Math.max(0.25, bar.height * enter);
              const x = (i - (bars.length - 1) / 2) * 1.35;
              return (
                <mesh key={bar.label} position={[x, h / 2, 0]}>
                  <boxGeometry args={[0.82, h, 0.82]} />
                  <meshStandardMaterial
                    color={i === bars.length - 1 ? '#F59E0B' : accent}
                    metalness={0.35}
                    roughness={0.3}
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
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Globe size={26} color={accent} />
          <span
            style={{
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
            fontSize: 48,
            fontWeight: 800,
            color: '#F8FAFC',
            maxWidth: 920,
            textShadow: '0 4px 24px rgba(0,0,0,0.8)',
          }}
        >
          {data.title}
        </div>
      </div>

      {assets?.reaction ? (
        <div style={{ position: 'absolute', top: 72, right: 96, transform: `scale(${enter})` }}>
          <Img src={staticFile(assets.reaction)} style={{ width: 220 }} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
