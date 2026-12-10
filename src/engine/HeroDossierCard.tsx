import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EDITORIAL_FONTS, EDITORIAL_ZONES, resolveBeatZone } from '../theme/editorialTheme';
import type { ResolvedAssets, ZoneMode } from '../types';
import { SceneShell, useTactileFrame, useWordReveal } from './SceneShell';

interface DossierFact {
  label: string;
  value: string;
  highlight?: boolean;
}

export const HeroDossierCard: React.FC<{
  heroTitle: string;
  zone?: ZoneMode;
  assets?: ResolvedAssets;
  sourceCitation?: string;
  data?: {
    stamp?: string;
    caseId?: string;
    facts?: DossierFact[];
    summary?: string;
  };
}> = ({ heroTitle, zone, assets, sourceCitation, data }) => {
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

  const cutoutOrPhoto = assets?.cutout ?? assets?.photo;

  return (
    <SceneShell
      style="dossier"
      zone={zone}
      heroTitle={heroTitle}
      badgeText={data?.caseId ?? 'CASE FILE'}
      sourceCitation={sourceCitation}
      assets={assets}
    >
      <div
        style={{
          width: '100%',
          display: 'grid',
          gridTemplateColumns: cutoutOrPhoto ? '1.25fr 0.75fr' : '1fr',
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
            padding: '44px 48px',
            boxShadow: palette.cardShadow,
            position: 'relative',
            transform: `scale(${cardEnter})`,
          }}
        >
          {data?.stamp && (
            <div
              style={{
                position: 'absolute',
                right: 36,
                top: 26,
                padding: '10px 22px',
                border: '5px solid #DC2626',
                color: '#DC2626',
                fontFamily: EDITORIAL_FONTS.poster,
                fontSize: 36,
                letterSpacing: 3,
                transform: `rotate(-8deg) scale(${stampScale})`,
              }}
            >
              {data.stamp}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {facts.map((f, idx) => {
              const rev = useWordReveal(f.value, 0.35 + idx * 0.25);
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    borderBottom: '2px dashed #CBD5E1',
                    paddingBottom: 14,
                    opacity: rev,
                    transform: `translateY(${interpolate(rev, [0, 1], [16, 0])}px)`,
                  }}
                >
                  <span style={{ fontFamily: EDITORIAL_FONTS.mono, fontSize: 22, fontWeight: 700, color: '#475569' }}>
                    {f.label}
                  </span>
                  <span
                    style={{
                      fontFamily: EDITORIAL_FONTS.poster,
                      fontSize: 52,
                      color: f.highlight ? '#DC2626' : '#111827',
                    }}
                  >
                    {f.value}
                  </span>
                </div>
              );
            })}
          </div>

          {data?.summary && (
            <p style={{ margin: '24px 0 0', fontSize: 28, lineHeight: 1.4, color: '#1F2937', fontWeight: 700 }}>
              {data.summary}
            </p>
          )}
        </div>

        {cutoutOrPhoto && (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Img
              src={staticFile(cutoutOrPhoto)}
              style={{
                width: '100%',
                height: 520,
                objectFit: assets?.cutout ? 'contain' : 'cover',
                borderRadius: assets?.cutout ? 0 : 12,
                filter: assets?.cutout ? 'drop-shadow(0 24px 36px rgba(17,24,39,0.3))' : undefined,
                transform: `rotate(2deg) scale(${cardEnter})`,
              }}
            />
          </div>
        )}
      </div>
    </SceneShell>
  );
};
