import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import {
  CameraRig25D,
  HalftoneCutoutFrame,
  MicroBeatZoom,
} from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useViewportMetrics, useWordReveal } from './SceneShell';

interface EvidenceNode {
  title: string;
  detail: string;
}

const EvidenceNodeRow: React.FC<{ node: EvidenceNode; index: number; isVertical: boolean }> = ({
  node,
  index,
  isVertical,
}) => {
  const rev = useWordReveal(node.title, 0.22 + index * 0.24);
  return (
    <div
      style={{
        borderLeft: '6px solid #FF4A2E',
        paddingLeft: 22,
        opacity: rev,
        transform: `translateX(${interpolate(rev, [0, 1], [36, 0])}px)`,
      }}
    >
      <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: isVertical ? 44 : 54, color: '#F8FAFC', lineHeight: 1 }}>
        {node.title}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.body, fontSize: isVertical ? 23 : 26, color: '#CBD5E1', marginTop: 6 }}>
        {node.detail}
      </div>
    </div>
  );
};

export const HeroEvidenceBoard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    nodes?: EvidenceNode[];
    clockTag?: string;
  };
}> = ({ heroTitle, zone, shellMode, allowCutout, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const { width, height, isVertical, padX, bottomSafe } = useViewportMetrics();
  const nodes = data?.nodes ?? [
    { title: 'EXHIBIT LOG', detail: 'Primary filing under verification' },
    { title: 'TIMELINE GAP', detail: 'Audit mismatch flagged on record' },
  ];

  const stringDraw = interpolate(frame, [8, 38], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const useCutout = allowCutout !== false && Boolean(assets?.cutout);
  const visualAsset = useCutout ? assets?.cutout : assets?.photo;

  return (
    <SceneShell
      style="evidence"
      zone={zone}
      shellMode={shellMode ?? 'dark-cinema'}
      heroTitle={heroTitle}
      badgeText={data?.clockTag ?? 'T+ EVIDENCE'}
      sourceCitation={sourceCitation}
      assets={assets}
      hideHeader
      fullBleedStage
    >
      <CameraRig25D zoomPunch={1.06} tiltDeg={0.8}>
        <MicroBeatZoom peakScale={1.05}>
          <div
            style={{
              width: '100%',
              height: '100%',
              position: 'relative',
              padding: `${isVertical ? 76 : 48}px ${padX}px ${bottomSafe}px`,
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: isVertical ? 24 : 32,
            }}
          >
            {/* Responsive Red-Yarn SVG Lines */}
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.55 }}
            >
              {isVertical ? (
                <>
                  <line
                    x1={width * 0.5}
                    y1={height * 0.36}
                    x2={width * 0.22}
                    y2={height * 0.54}
                    stroke="#FF4A2E"
                    strokeWidth={4}
                    strokeDasharray={900}
                    strokeDashoffset={900 * (1 - stringDraw)}
                  />
                  <line
                    x1={width * 0.5}
                    y1={height * 0.36}
                    x2={width * 0.78}
                    y2={height * 0.54}
                    stroke="#FF4A2E"
                    strokeWidth={4}
                    strokeDasharray={900}
                    strokeDashoffset={900 * (1 - stringDraw)}
                  />
                </>
              ) : (
                <>
                  <line x1={480} y1={520} x2={1020} y2={300} stroke="#FF4A2E" strokeWidth={5} strokeDasharray={900} strokeDashoffset={900 * (1 - stringDraw)} />
                  <line x1={480} y1={520} x2={1020} y2={520} stroke="#FF4A2E" strokeWidth={5} strokeDasharray={900} strokeDashoffset={900 * (1 - stringDraw)} />
                  <line x1={480} y1={520} x2={1020} y2={740} stroke="#FF4A2E" strokeWidth={5} strokeDasharray={900} strokeDashoffset={900 * (1 - stringDraw)} />
                </>
              )}
            </svg>

            {/* Header */}
            <div style={{ zIndex: 6 }}>
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: isVertical ? 18 : 18,
                  fontWeight: 800,
                  color: '#FF4A2E',
                  letterSpacing: /[\u0900-\u097F]/.test(data?.clockTag ?? '') ? 0 : 3,
                  marginBottom: 8,
                }}
              >
                {data?.clockTag ?? 'EVIDENCE BOARD'}
              </div>
              <div
                style={{
                  fontFamily: EDITORIAL_FONTS.poster,
                  fontSize: isVertical ? 58 : 68,
                  lineHeight: /[\u0900-\u097F]/.test(heroTitle || '') ? 1.24 : 0.96,
                  color: '#F8FAFC',
                  textTransform: /[\u0900-\u097F]/.test(heroTitle || '') ? 'none' : 'uppercase',
                }}
              >
                {heroTitle}
              </div>
            </div>

            {/* Responsive Content Area: Cutout/Photo + Evidence Nodes */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: isVertical ? 'column' : 'row',
                alignItems: 'center',
                justifyContent: isVertical ? 'center' : 'space-between',
                gap: isVertical ? 28 : 56,
                zIndex: 6,
              }}
            >
              {visualAsset && (
                <div
                  style={{
                    width: isVertical ? '100%' : 520,
                    height: isVertical ? 360 : 480,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {useCutout ? (
                    <HalftoneCutoutFrame
                      src={staticFile(visualAsset)}
                      width={isVertical ? 400 : 500}
                      height={isVertical ? 350 : 460}
                      delaySec={0.08}
                    />
                  ) : (
                    <Img
                      src={staticFile(visualAsset)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        borderRadius: 14,
                        border: '2px solid rgba(255, 74, 46, 0.55)',
                      }}
                    />
                  )}
                </div>
              )}

              <div
                style={{
                  flex: 1,
                  width: isVertical ? '100%' : undefined,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: isVertical ? 24 : 36,
                }}
              >
                {nodes.slice(0, 3).map((n, idx) => (
                  <EvidenceNodeRow key={idx} node={n} index={idx} isVertical={isVertical} />
                ))}
              </div>
            </div>
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
