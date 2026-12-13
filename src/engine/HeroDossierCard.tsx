import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Highlight } from '@remotion/rough-notation';
import { CameraRig25D, HalftoneCutoutFrame, MicroBeatZoom } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useScenePalette, useTactileFrame, useViewportMetrics, useWordReveal } from './SceneShell';

interface DossierFact {
  label: string;
  value: string;
  highlight?: boolean;
}

const DossierFactRow: React.FC<{ fact: DossierFact; index: number; isVertical: boolean }> = ({
  fact,
  index,
  isVertical,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rev = useWordReveal(fact.value, 0.25 + index * 0.24);
  const hlProg = interpolate(frame, [Math.round(fps * (0.6 + index * 0.3)), Math.round(fps * (1.1 + index * 0.3))], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: 18,
        borderBottom: '2px dashed #CBD5E1',
        paddingBottom: 12,
        opacity: rev,
        transform: `translateY(${interpolate(rev, [0, 1], [16, 0])}px)`,
      }}
    >
      <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: isVertical ? 20 : 22, fontWeight: 700, color: '#475569' }}>
        {fact.label}
      </span>
      <span
        style={{
          fontFamily: EDITORIAL_FONTS.poster,
          fontSize: isVertical ? 40 : 52,
          color: fact.highlight ? '#DC2626' : '#111827',
          textAlign: 'right',
        }}
      >
        {fact.highlight ? (
          <Highlight color="rgba(250, 204, 21, 0.45)" progress={hlProg}>
            {fact.value}
          </Highlight>
        ) : (
          fact.value
        )}
      </span>
    </div>
  );
};

export const HeroDossierCard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  shellMode?: ShellMode;
  allowCutout?: boolean;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    stamp?: string;
    caseId?: string;
    facts?: DossierFact[];
    summary?: string;
  };
}> = ({ heroTitle, zone, shellMode, allowCutout, assets, sourceCitation, data }) => {
  const frame = useCurrentFrame();
  const tactile = useTactileFrame(12);
  const { fps } = useVideoConfig();
  const { isVertical } = useViewportMetrics();
  const palette = useScenePalette(zone, 'dossier', shellMode);

  const cardEnter = spring({ frame: tactile, fps, config: { damping: 14, stiffness: 125 } });
  const stampScale = spring({ frame: Math.max(0, frame - 16), fps, config: { damping: 10, stiffness: 170 } });
  const facts: DossierFact[] = data?.facts?.length
    ? data.facts
    : [
        { label: 'RECORD', value: 'VERIFIED FILING', highlight: true },
        { label: 'STATUS', value: 'ON RECORD' },
      ];

  const isCutout = allowCutout !== false && Boolean(assets?.cutout);
  const visualAsset = isCutout ? assets?.cutout : assets?.photo;

  return (
    <SceneShell
      style="dossier"
      zone={zone}
      shellMode={shellMode}
      heroTitle={heroTitle}
      badgeText={data?.caseId ?? 'CASE FILE'}
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <CameraRig25D zoomPunch={1.05} tiltDeg={0.8}>
        <MicroBeatZoom peakScale={1.05}>
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              gridTemplateColumns: visualAsset && !isVertical ? '1.25fr 0.75fr' : '1fr',
              gap: isVertical ? 26 : 44,
              alignItems: 'center',
              alignContent: 'center',
            }}
          >
            {visualAsset && isVertical && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                {isCutout ? (
                  <HalftoneCutoutFrame src={staticFile(visualAsset)} width={420} height={320} delaySec={0.05} />
                ) : (
                  <Img
                    src={staticFile(visualAsset)}
                    style={{
                      width: '100%',
                      height: 320,
                      objectFit: 'cover',
                      borderRadius: 14,
                      border: '3px solid #FFFFFF',
                      boxShadow: palette.cardShadow,
                    }}
                  />
                )}
              </div>
            )}

            <div
              style={{
                backgroundColor: 'rgba(250, 247, 239, 0.96)',
                backgroundImage:
                  'repeating-linear-gradient(transparent, transparent 48px, rgba(59, 130, 246, 0.14) 49px)',
                border: '2.5px solid #D6CFC0',
                borderRadius: 14,
                padding: isVertical ? '26px 28px 30px' : '34px 44px 40px',
                boxShadow: palette.cardShadow,
                position: 'relative',
                transform: `scale(${cardEnter})`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 18,
                  paddingBottom: 12,
                  borderBottom: '2px solid #E2DDD0',
                }}
              >
                <span
                  style={{
                    fontFamily: EDITORIAL_FONTS.mono,
                    fontSize: 17,
                    fontWeight: 800,
                    letterSpacing: /[\u0900-\u097F]/.test(data?.caseId ?? '') ? 0 : 2,
                    color: '#64748B',
                  }}
                >
                  {data?.caseId ?? 'OFFICIAL RECORD'}
                </span>
                {data?.stamp && (
                  <div
                    style={{
                      padding: '6px 14px',
                      border: '4px solid #DC2626',
                      borderRadius: 4,
                      color: '#DC2626',
                      backgroundColor: 'rgba(254, 242, 242, 0.92)',
                      fontFamily: EDITORIAL_FONTS.poster,
                      fontSize: isVertical ? 24 : 30,
                      letterSpacing: /[\u0900-\u097F]/.test(data.stamp) ? 0 : 2.5,
                      transform: `rotate(-4deg) scale(${stampScale})`,
                    }}
                  >
                    {data.stamp}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 16 : 22 }}>
                {facts.slice(0, 4).map((f, idx) => (
                  <DossierFactRow key={idx} fact={f} index={idx} isVertical={isVertical} />
                ))}
              </div>

              {data?.summary && (
                <p style={{ margin: '20px 0 0', fontSize: isVertical ? 24 : 26, lineHeight: 1.35, color: '#1F2937', fontWeight: 700 }}>
                  {data.summary}
                </p>
              )}
            </div>

            {visualAsset && !isVertical && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                {isCutout ? (
                  <HalftoneCutoutFrame src={staticFile(visualAsset)} width={480} height={490} delaySec={0.08} />
                ) : (
                  <Img
                    src={staticFile(visualAsset)}
                    style={{
                      width: '100%',
                      height: 490,
                      objectFit: 'cover',
                      borderRadius: 12,
                      boxShadow: palette.cardShadow,
                      transform: `rotate(1.5deg) scale(${cardEnter})`,
                    }}
                  />
                )}
              </div>
            )}
          </div>
        </MicroBeatZoom>
      </CameraRig25D>
    </SceneShell>
  );
};
