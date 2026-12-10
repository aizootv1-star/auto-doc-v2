import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useWordReveal } from './SceneShell';

export const HeroEvidenceBoard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    nodes?: Array<{ title: string; detail: string }>;
    clockTag?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const nodes = data?.nodes ?? [
    { title: 'SHELL ENTITIES', detail: 'Offshore routing flagged' },
    { title: 'BOARD EXIT', detail: 'Auditors resigned mid-term' },
    { title: 'DEBT DEFAULT', detail: 'Lenders triggered covenants' },
  ];

  const stringDraw = interpolate(frame, [10, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cutoutOrPhoto = assets?.cutout ?? assets?.photo;

  return (
    <SceneShell
      style="evidence"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.clockTag ?? 'T+ EVIDENCE'}
      sourceCitation={sourceCitation}
      assets={assets}
      fullBleedStage
    >
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        <svg width={1920} height={820} viewBox="0 0 1920 820" style={{ position: 'absolute', inset: 0 }}>
          <line
            x1={480}
            y1={420}
            x2={1080}
            y2={200}
            stroke="#FF4A2E"
            strokeWidth={5}
            strokeDasharray={900}
            strokeDashoffset={900 * (1 - stringDraw)}
          />
          <line
            x1={480}
            y1={420}
            x2={1080}
            y2={420}
            stroke="#FF4A2E"
            strokeWidth={5}
            strokeDasharray={900}
            strokeDashoffset={900 * (1 - stringDraw)}
          />
          <line
            x1={480}
            y1={420}
            x2={1080}
            y2={640}
            stroke="#FF4A2E"
            strokeWidth={5}
            strokeDasharray={900}
            strokeDashoffset={900 * (1 - stringDraw)}
          />
        </svg>

        {cutoutOrPhoto && (
          <div style={{ position: 'absolute', left: 96, top: 110, width: 520, height: 540 }}>
            <Img
              src={staticFile(cutoutOrPhoto)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: assets?.cutout ? 'contain' : 'cover',
                borderRadius: assets?.cutout ? 0 : 12,
                filter: assets?.cutout
                  ? 'grayscale(0.45) contrast(1.18) drop-shadow(0 24px 36px rgba(0,0,0,0.75))'
                  : 'grayscale(1) contrast(1.22)',
              }}
            />
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            right: 88,
            top: 90,
            width: 820,
            display: 'flex',
            flexDirection: 'column',
            gap: 36,
          }}
        >
          {nodes.slice(0, 3).map((n, idx) => {
            const rev = useWordReveal(n.title, 0.35 + idx * 0.3);
            return (
              <div
                key={idx}
                style={{
                  borderLeft: '6px solid #FF4A2E',
                  paddingLeft: 26,
                  opacity: rev,
                  transform: `translateX(${interpolate(rev, [0, 1], [40, 0])}px)`,
                }}
              >
                <div style={{ fontFamily: EDITORIAL_FONTS.poster, fontSize: 56, color: '#F8FAFC', lineHeight: 1 }}>
                  {n.title}
                </div>
                <div style={{ fontFamily: EDITORIAL_FONTS.body, fontSize: 26, color: '#CBD5E1', marginTop: 8 }}>
                  {n.detail}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SceneShell>
  );
};
