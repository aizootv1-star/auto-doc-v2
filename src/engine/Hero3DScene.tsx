import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Beat3DScene, ReactionMood, ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import { SceneShell, useScenePalette, useViewportMetrics, useWordReveal } from './SceneShell';

interface Hero3DSceneProps {
  data: Beat3DScene;
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  reactionMood?: ReactionMood;
  sourceCitation?: string;
}

export const Hero3DScene: React.FC<Hero3DSceneProps> = ({
  data,
  heroTitle,
  zone,
  shellMode,
  assets,
  sourceCitation,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { isVertical, padX, bottomSafe } = useViewportMetrics();
  const palette = useScenePalette(zone, '3d', shellMode);
  const accent = data.accentColor ?? palette.accentSecondary;

  const rotY = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, Math.PI * 0.85], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const camZ = interpolate(frame, [0, Math.max(1, durationInFrames)], [8.6, 7.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const isHindiTitle = /[\u0900-\u097F]/.test(data.title || '');

  const bars = data.bars ?? [
    { label: '2023 • 1.2x', height: 1.2 },
    { label: '2024 • 2.0x', height: 2.0 },
    { label: '2025 • 3.1x', height: 3.1 },
    { label: '2027 • 4.0x', height: 4.0 },
  ];
  const statReveal = useWordReveal(data.title, 0.35);

  return (
    <SceneShell
      style="3d"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText="3D INFRASTRUCTURE"
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        <ThreeCanvas
          width={width}
          height={height}
          camera={{ position: [0, 2.2, camZ], fov: 45 }}
          style={{ width: '100%', height: '100%' }}
        >
          <ambientLight intensity={0.75} />
          <directionalLight position={[6, 10, 6]} intensity={1.4} />
          <group rotation={[0.26, rotY, 0]}>
            {data.variant === 'globe' ? (
              <mesh>
                <sphereGeometry args={[2.3, 28, 28]} />
                <meshStandardMaterial color={accent} wireframe />
              </mesh>
            ) : (
              bars.map((b, idx) => {
                const x = (idx - (bars.length - 1) / 2) * 1.9;
                const h = Math.max(0.3, b.height * Math.max(0.15, statReveal));
                return (
                  <mesh key={idx} position={[x, h / 2 - 1.4, 0]}>
                    <boxGeometry args={[1.1, h, 1.1]} />
                    <meshStandardMaterial color={idx === bars.length - 1 ? palette.danger : accent} />
                  </mesh>
                );
              })
            )}
          </group>
        </ThreeCanvas>

        {/* Layer (c): Hammer Title Overlay */}
        <div
          style={{
            position: 'absolute',
            left: padX,
            right: padX,
            bottom: bottomSafe,
            fontFamily: EDITORIAL_FONTS.poster,
            fontSize: isVertical ? 58 : 88,
            lineHeight: isHindiTitle ? 1.24 : 0.95,
            color: palette.ink,
            textTransform: isHindiTitle ? 'none' : 'uppercase',
            opacity: statReveal,
            maxWidth: isVertical ? '100%' : 1480,
          }}
        >
          {data.title}
        </div>
      </div>
    </SceneShell>
  );
};
