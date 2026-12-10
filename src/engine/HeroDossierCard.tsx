import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig25D } from '../presets/MotionPrimitives';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ShellMode, ZoneMode } from '../types';
import { SceneShell, useTactileFrame, useWordReveal } from './SceneShell';

interface DossierFact {
  label: string;
  value: string;
  highlight?: boolean;
}

const DossierFactRow: React.FC<{ fact: DossierFact; index: number }> = ({ fact, index }) => {
  const rev = useWordReveal(fact.value, 0.3 + index * 0.25);
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: 24,
        borderBottom: '2px dashed #CBD5E1',
        paddingBottom: 14,
        opacity: rev,
        transform: `translateY(${interpolate(rev, [0, 1], [16, 0])}px)`,
      }}
    >
      <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, fontWeight: 700, color: '#475569' }}>
        {fact.label}
      </span>
      <span
        style={{
          fontFamily: EDITORIAL_FONTS.poster,
          fontSize: 52,
          color: fact.highlight ? '#DC2626' : '#111827',
          textAlign: 'right',
        }}
      >
        {fact.value}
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
  const palette = EDITORIAL_ZONES[resolveBeatZone(zone, 'dossier')];

  const cardEnter = spring({ frame: tactile, fps, config: { damping: 14, stiffness: 110 } });
  const stampScale = spring({ frame: Math.max(0, frame - 18), fps, config: { damping: 10, stiffness: 160 } });
  const facts: DossierFact[] = data?.facts?.length
    ? data.facts
    : [
        { label: 'STATUS', value: 'UNDER AUDIT', highlight: true },
        { label: 'FILING', value: 'ROC / MCA RECORD' },
        { label: 'PERIOD', value: 'FY 2019 — 2024' },
      ];

  const visualAsset =
    allowCutout === false
      ? assets?.photo
      : assets?.cutout ?? assets?.photo;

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
      <CameraRig25D zoomPunch={1.04} tiltDeg={0.8}>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'grid',
            gridTemplateColumns: visualAsset ? '1.25fr 0.75fr' : '1fr',
            gap: 44,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(250, 247, 239, 0.96)',
              backgroundImage: 'repeating-linear-gradient(transparent, transparent 48px, rgba(59, 130, 246, 0.14) 49px)',
              border: '2.5px solid #D6CFC0',
              borderRadius: 12,
              padding: '34px 44px 40px',
              boxShadow: palette.cardShadow,
              position: 'relative',
              transform: `scale(${cardEnter})`,
            }}
          >
            {/* Dedicated non-overlapping top header slot for caseId + stamp */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 22,
                paddingBottom: 14,
                borderBottom: '2px solid #E2DDD0',
              }}
            >
              <span
                style={{
                  fontFamily: EDITORIAL_FONTS.mono,
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: 2,
                  color: '#64748B',
                }}
              >
                {data?.caseId ?? 'OFFICIAL RECORD'}
              </span>
              {data?.stamp && (
                <div
                  style={{
                    padding: '6px 18px',
                    border: '4px solid #DC2626',
                    borderRadius: 4,
                    color: '#DC2626',
                    backgroundColor: 'rgba(254, 242, 242, 0.9)',
                    fontFamily: EDITORIAL_FONTS.poster,
                    fontSize: 30,
                    letterSpacing: 3,
                    transform: `rotate(-4deg) scale(${stampScale})`,
                  }}
                >
                  {data.stamp}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {facts.slice(0, 4).map((f, idx) => (
                <DossierFactRow key={idx} fact={f} index={idx} />
              ))}
            </div>

            {data?.summary && (
              <p style={{ margin: '24px 0 0', fontSize: 26, lineHeight: 1.38, color: '#1F2937', fontWeight: 700 }}>
                {data.summary}
              </p>
            )}
          </div>

          {visualAsset && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Img
                src={staticFile(visualAsset)}
                style={{
                  width: '100%',
                  height: 490,
                  objectFit: allowCutout !== false && assets?.cutout ? 'contain' : 'cover',
                  borderRadius: allowCutout !== false && assets?.cutout ? 0 : 12,
                  filter: allowCutout !== false && assets?.cutout ? 'drop-shadow(0 24px 36px rgba(17,24,39,0.3))' : undefined,
                  transform: `rotate(2deg) scale(${cardEnter})`,
                }}
              />
            </div>
          )}
        </div>
      </CameraRig25D>
    </SceneShell>
  );
};
