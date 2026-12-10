import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { CameraRig25D } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

interface EvidenceNode {
  title: string;
  detail: string;
}

const EvidenceNodeRow: React.FC<{ node: EvidenceNode; index: number }> = ({ node, index }) => {
  const rev = useWordReveal(node.title, 0.3 + index * 0.28);
  return (
    <div
      style={{
        borderLeft: '6px solid #FF4A2E',
        paddingLeft: 26,
        opacity: rev,
        transform: `translateX(${interpolate(rev, [0, 1], [40, 0])}px)`,
      }}
    >
      <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 56, color: '#F8FAFC', lineHeight: 1 }}>
        {node.title}
      </div>
      <div style={{ fontFamily: EDITORIAL_FONTS.body, fontSize: 26, color: '#CBD5E1', marginTop: 8 }}>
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
  const nodes = data?.nodes ?? [
    { title: 'SHELL ENTITIES', detail: 'Offshore routing flagged' },
    { title: 'BOARD EXIT', detail: 'Auditors resigned mid-term' },
    { title: 'DEBT DEFAULT', detail: 'Lenders triggered covenants' },
  ];

  const stringDraw = interpolate(frame, [10, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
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
      <CameraRig25D zoomPunch={1.05} tiltDeg={0.8}>
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              left: 84,
              top: 48,
              zIndex: 6,
            }}
          >
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.mono,
                fontSize: 18,
                fontWeight: 800,
                color: '#FF4A2E',
                letterSpacing: 3,
                marginBottom: 8,
              }}
            >
              {data?.clockTag ?? 'EVIDENCE BOARD'}
            </div>
            <div
              style={{
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: 68,
                lineHeight: 0.96,
                color: '#F8FAFC',
                textTransform: 'uppercase',
              }}
            >
              {heroTitle}
            </div>
          </div>

          <svg width={1920} height={820} viewBox="0 0 1920 820" style={{ position: 'absolute', left: 0, top: 140 }}>
            <line
              x1={480}
              y1={400}
              x2={1040}
              y2={180}
              stroke="#FF4A2E"
              strokeWidth={5}
              strokeDasharray={900}
              strokeDashoffset={900 * (1 - stringDraw)}
            />
            <line
              x1={480}
              y1={400}
              x2={1040}
              y2={400}
              stroke="#FF4A2E"
              strokeWidth={5}
              strokeDasharray={900}
              strokeDashoffset={900 * (1 - stringDraw)}
            />
            <line
              x1={480}
              y1={400}
              x2={1040}
              y2={620}
              stroke="#FF4A2E"
              strokeWidth={5}
              strokeDasharray={900}
              strokeDashoffset={900 * (1 - stringDraw)}
            />
          </svg>

          {visualAsset && (
            <div style={{ position: 'absolute', left: 88, top: 230, width: 520, height: 480 }}>
              <Img
                src={staticFile(visualAsset)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: useCutout ? 'contain' : 'cover',
                  borderRadius: useCutout ? 0 : 14,
                  border: useCutout ? undefined : '2px solid rgba(255, 74, 46, 0.45)',
                  filter: useCutout
                    ? 'grayscale(0.35) contrast(1.16) drop-shadow(0 24px 36px rgba(0,0,0,0.75))'
                    : 'grayscale(0.4) contrast(1.15)',
                }}
              />
            </div>
          )}

          <div
            style={{
              position: 'absolute',
              right: 84,
              top: 230,
              width: 820,
              display: 'flex',
              flexDirection: 'column',
              gap: 38,
            }}
          >
            {nodes.slice(0, 3).map((n, idx) => (
              <EvidenceNodeRow key={idx} node={n} index={idx} />
            ))}
          </div>
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
